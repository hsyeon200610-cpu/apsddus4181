import 'dotenv/config';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import zlib from 'node:zlib';
import express from 'express';
import { INITIAL_PORTFOLIO_DATA } from './src/data/initialPortfolio.ts';
import { MASTER_RECREATION_PROMPT } from './src/data/recreationPrompt.ts';
import type { PortfolioData } from './src/types/portfolio.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = 3000;
const DATA_DIR = path.resolve(__dirname, 'data');
const UPLOADS_DIR = path.join(DATA_DIR, 'uploads');
const PORTFOLIO_FILE = path.join(DATA_DIR, 'portfolio.json');
const SECRET_FILE = path.join(DATA_DIR, '.session_secret');

const ALLOWED_MIME_EXTENSIONS: Record<string, string> = {
  'image/jpeg': '.jpg',
  'image/jpg': '.jpg',
  'image/png': '.png',
  'image/webp': '.webp',
  'image/avif': '.avif',
  'image/gif': '.gif',
  'image/tiff': '.tiff',
};

function ensureStorageDirs(): void {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  if (!fs.existsSync(UPLOADS_DIR)) {
    fs.mkdirSync(UPLOADS_DIR, { recursive: true });
  }
}

function getSessionSecret(): string {
  ensureStorageDirs();
  if (fs.existsSync(SECRET_FILE)) {
    const existing = fs.readFileSync(SECRET_FILE, 'utf8').trim();
    if (existing.length >= 32) {
      return existing;
    }
  }
  const secret = crypto.randomBytes(32).toString('hex');
  fs.writeFileSync(SECRET_FILE, secret, 'utf8');
  return secret;
}

const SESSION_SECRET = getSessionSecret();

function readPortfolio(): PortfolioData {
  ensureStorageDirs();
  if (!fs.existsSync(PORTFOLIO_FILE)) {
    fs.writeFileSync(PORTFOLIO_FILE, JSON.stringify(INITIAL_PORTFOLIO_DATA, null, 2), 'utf8');
    return INITIAL_PORTFOLIO_DATA;
  }
  try {
    const raw = fs.readFileSync(PORTFOLIO_FILE, 'utf8');
    const parsed = JSON.parse(raw) as PortfolioData;
    if (!parsed || !Array.isArray(parsed.projects)) {
      return INITIAL_PORTFOLIO_DATA;
    }
    return parsed;
  } catch {
    return INITIAL_PORTFOLIO_DATA;
  }
}

function writePortfolio(data: PortfolioData): PortfolioData {
  ensureStorageDirs();
  const payload: PortfolioData = {
    ...data,
    updatedAt: new Date().toISOString(),
  };
  const tempPath = `${PORTFOLIO_FILE}.tmp`;
  fs.writeFileSync(tempPath, JSON.stringify(payload, null, 2), 'utf8');
  fs.renameSync(tempPath, PORTFOLIO_FILE);
  return payload;
}

function getAdminPassword(): string {
  const configured = process.env.ADMIN_PASSWORD?.trim();
  return configured && configured.length > 0 ? configured : '0731';
}

function safeCompareStrings(a: string, b: string): boolean {
  const hashA = crypto.createHash('sha256').update(a).digest();
  const hashB = crypto.createHash('sha256').update(b).digest();
  return crypto.timingSafeEqual(hashA, hashB);
}

function createAuthToken(): string {
  const expiresAt = Date.now() + 1000 * 60 * 60 * 24;
  const nonce = crypto.randomBytes(12).toString('hex');
  const payload = `${expiresAt}.${nonce}`;
  const sig = crypto.createHmac('sha256', SESSION_SECRET).update(payload).digest('hex');
  return `${payload}.${sig}`;
}

function verifyAuthToken(token: string | undefined): boolean {
  if (!token) return false;
  const parts = token.split('.');
  if (parts.length !== 3) return false;
  const [expiresStr, nonce, sig] = parts;
  const expiresAt = Number(expiresStr);
  if (!Number.isFinite(expiresAt) || Date.now() > expiresAt) return false;
  const expectedSig = crypto
    .createHmac('sha256', SESSION_SECRET)
    .update(`${expiresStr}.${nonce}`)
    .digest('hex');
  return safeCompareStrings(sig, expectedSig);
}

function requireAdmin(
  req: express.Request,
  res: express.Response,
  next: express.NextFunction
): void {
  const authHeader = req.headers.authorization;
  const token = authHeader?.startsWith('Bearer ') ? authHeader.slice(7).trim() : undefined;
  if (!verifyAuthToken(token)) {
    res.status(401).json({ error: '관리자 인증이 필요합니다.' });
    return;
  }
  next();
}

function getEmailConfigStatus(portfolio: PortfolioData): {
  configured: boolean;
  providerLabel: string;
  recipientEmail: string;
} {
  const apiKey = process.env.RESEND_API_KEY?.trim() || '';
  const targetEmail =
    process.env.CONTACT_TO_EMAIL?.trim() ||
    portfolio.contact.email.trim() ||
    'apsddus4181@gmail.com';
  const configured = Boolean(apiKey && targetEmail);
  return {
    configured,
    providerLabel: configured ? 'Resend Email Service' : '미연결',
    recipientEmail: targetEmail,
  };
}

const EXCLUDED_DIRS = new Set(['node_modules', 'dist', '.git', '.aistudio']);
const EXCLUDED_FILES = new Set(['.env', '.env.local', '.env.production', '.session_secret']);

function collectProjectFiles(dir: string, baseDir: string): Array<{ relPath: string; fullPath: string }> {
  const entries = fs.readdirSync(dir, { withFileTypes: true });
  const results: Array<{ relPath: string; fullPath: string }> = [];
  for (const entry of entries) {
    if (EXCLUDED_FILES.has(entry.name)) continue;
    const fullPath = path.join(dir, entry.name);
    const relPath = path.relative(baseDir, fullPath).split(path.sep).join('/');
    if (entry.isDirectory()) {
      if (EXCLUDED_DIRS.has(entry.name)) continue;
      results.push(...collectProjectFiles(fullPath, baseDir));
    } else if (entry.isFile()) {
      results.push({ relPath, fullPath });
    }
  }
  return results.sort((a, b) => a.relPath.localeCompare(b.relPath));
}

function buildZipBuffer(entries: Array<{ name: string; data: Buffer }>): Buffer {
  const localChunks: Buffer[] = [];
  const centralChunks: Buffer[] = [];
  let offset = 0;

  for (const entry of entries) {
    const nameBuf = Buffer.from(entry.name, 'utf8');
    const crc = zlib.crc32(entry.data) >>> 0;
    const compressed = zlib.deflateRawSync(entry.data);
    const useDeflate = compressed.length < entry.data.length;
    const payload = useDeflate ? compressed : entry.data;
    const method = useDeflate ? 8 : 0;

    const localHeader = Buffer.alloc(30);
    localHeader.writeUInt32LE(0x04034b50, 0);
    localHeader.writeUInt16LE(20, 4);
    localHeader.writeUInt16LE(0x0800, 6);
    localHeader.writeUInt16LE(method, 8);
    localHeader.writeUInt16LE(0, 10);
    localHeader.writeUInt16LE(0, 12);
    localHeader.writeUInt32LE(crc, 14);
    localHeader.writeUInt32LE(payload.length, 18);
    localHeader.writeUInt32LE(entry.data.length, 22);
    localHeader.writeUInt16LE(nameBuf.length, 26);
    localHeader.writeUInt16LE(0, 28);

    localChunks.push(localHeader, nameBuf, payload);

    const centralHeader = Buffer.alloc(46);
    centralHeader.writeUInt32LE(0x02014b50, 0);
    centralHeader.writeUInt16LE(20, 4);
    centralHeader.writeUInt16LE(20, 6);
    centralHeader.writeUInt16LE(0x0800, 8);
    centralHeader.writeUInt16LE(method, 10);
    centralHeader.writeUInt16LE(0, 12);
    centralHeader.writeUInt16LE(0, 14);
    centralHeader.writeUInt32LE(crc, 16);
    centralHeader.writeUInt32LE(payload.length, 20);
    centralHeader.writeUInt32LE(entry.data.length, 24);
    centralHeader.writeUInt16LE(nameBuf.length, 28);
    centralHeader.writeUInt16LE(0, 30);
    centralHeader.writeUInt16LE(0, 32);
    centralHeader.writeUInt16LE(0, 34);
    centralHeader.writeUInt16LE(0, 36);
    centralHeader.writeUInt32LE(0, 38);
    centralHeader.writeUInt32LE(offset, 42);

    centralChunks.push(centralHeader, nameBuf);
    offset += localHeader.length + nameBuf.length + payload.length;
  }

  const centralDir = Buffer.concat(centralChunks);
  const eocd = Buffer.alloc(22);
  eocd.writeUInt32LE(0x06054b50, 0);
  eocd.writeUInt16LE(0, 4);
  eocd.writeUInt16LE(0, 6);
  eocd.writeUInt16LE(entries.length, 8);
  eocd.writeUInt16LE(entries.length, 10);
  eocd.writeUInt32LE(centralDir.length, 12);
  eocd.writeUInt32LE(offset, 16);
  eocd.writeUInt16LE(0, 20);

  return Buffer.concat([...localChunks, centralDir, eocd]);
}

function buildBlueprintMarkdown(): string {
  const files = collectProjectFiles(__dirname, __dirname).filter(
    (f) => !f.relPath.startsWith('data/uploads/') && f.relPath !== 'bun.lock'
  );
  const sections: string[] = [
    '# HAN SEUNGYEON PHOTOGRAPHY — 완전 재현 마스터 프롬프트 & 전체 파일 원본',
    '',
    '## Part 1. 완전 재현 마스터 프롬프트',
    '',
    '```text',
    MASTER_RECREATION_PROMPT,
    '```',
    '',
    '---',
    '',
    '## Part 2. 전체 프로젝트 파일 원본',
    '',
  ];

  for (const file of files) {
    const ext = path.extname(file.relPath).replace('.', '') || 'text';
    const lang =
      ext === 'ts' || ext === 'tsx' || ext === 'json' || ext === 'html' || ext === 'css' || ext === 'toml'
        ? ext
        : 'text';
    const content = fs.readFileSync(file.fullPath, 'utf8');
    sections.push(`### \`/${file.relPath}\``);
    sections.push(`\`\`\`${lang}`);
    sections.push(content.replace(/\n$/, ''));
    sections.push('```');
    sections.push('');
  }

  return sections.join('\n');
}

async function startServer(): Promise<void> {
  ensureStorageDirs();
  const app = express();

  app.use(express.json({ limit: '10mb' }));

  app.get('/api/status', (_req, res) => {
    const portfolio = readPortfolio();
    const emailStatus = getEmailConfigStatus(portfolio);
    res.json({
      storageMode: 'server',
      storageLabel: '서버 저장소 연결됨 (원본 사진 및 변경 사항 저장)',
      emailConfigured: emailStatus.configured,
      emailProviderLabel: emailStatus.providerLabel,
      emailRecipient: emailStatus.recipientEmail,
    });
  });

  app.get('/api/portfolio', (_req, res) => {
    const data = readPortfolio();
    res.json(data);
  });

  app.post('/api/admin/login', (req, res) => {
    const password = typeof req.body?.password === 'string' ? req.body.password.trim() : '';
    if (!safeCompareStrings(password, getAdminPassword())) {
      res.status(401).json({ ok: false, error: '비밀번호가 일치하지 않습니다.' });
      return;
    }
    const token = createAuthToken();
    res.json({ ok: true, token });
  });

  app.get('/api/admin/verify', requireAdmin, (_req, res) => {
    res.json({ ok: true });
  });

  app.put('/api/portfolio', requireAdmin, (req, res) => {
    const body = req.body as PortfolioData;
    if (!body || !Array.isArray(body.projects) || !body.about || !body.contact) {
      res.status(400).json({ error: '유효하지 않은 포트폴리오 데이터 형식입니다.' });
      return;
    }
    const saved = writePortfolio(body);
    res.json(saved);
  });

  app.post(
    '/api/upload',
    requireAdmin,
    express.raw({ type: '*/*', limit: '50mb' }),
    (req, res) => {
      const mimeType = String(req.headers['x-file-type'] || req.headers['content-type'] || '')
        .split(';')[0]
        .trim()
        .toLowerCase();
      const ext = ALLOWED_MIME_EXTENSIONS[mimeType];
      if (!ext) {
        res.status(400).json({
          error: '지원되지 않는 이미지 형식입니다. (JPG, PNG, WEBP, AVIF, TIFF, GIF만 가능)',
        });
        return;
      }

      const buffer = req.body;
      if (!Buffer.isBuffer(buffer) || buffer.length === 0) {
        res.status(400).json({ error: '업로드할 파일 데이터가 비어 있습니다.' });
        return;
      }

      const fileId = crypto.randomUUID();
      const filename = `${fileId}${ext}`;
      const destination = path.join(UPLOADS_DIR, filename);
      fs.writeFileSync(destination, buffer);

      res.json({
        url: `/api/uploads/${filename}`,
        filename,
      });
    }
  );

  app.get('/api/uploads/:filename', (req, res) => {
    const safeName = path.basename(req.params.filename);
    const filePath = path.join(UPLOADS_DIR, safeName);
    if (!fs.existsSync(filePath)) {
      res.status(404).json({ error: 'Image not found' });
      return;
    }
    res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
    res.sendFile(filePath);
  });

  app.delete('/api/uploads/:filename', requireAdmin, (req, res) => {
    const safeName = path.basename(req.params.filename);
    const filePath = path.join(UPLOADS_DIR, safeName);
    if (fs.existsSync(filePath)) {
      fs.unlinkSync(filePath);
    }
    res.json({ ok: true });
  });

  app.get('/api/export/project.zip', requireAdmin, (_req, res) => {
    const files = collectProjectFiles(__dirname, __dirname);
    const entries: Array<{ name: string; data: Buffer }> = files.map((file) => ({
      name: `han-seungyeon-portfolio/${file.relPath}`,
      data: fs.readFileSync(file.fullPath),
    }));
    entries.push({
      name: 'han-seungyeon-portfolio/RECREATION_PROMPT.md',
      data: Buffer.from(`# HAN SEUNGYEON PHOTOGRAPHY — Recreation Prompt\n\n\`\`\`text\n${MASTER_RECREATION_PROMPT}\n\`\`\`\n`, 'utf8'),
    });
    const zipBuffer = buildZipBuffer(entries);
    res.setHeader('Content-Type', 'application/zip');
    res.setHeader('Content-Disposition', 'attachment; filename="han-seungyeon-portfolio.zip"');
    res.send(zipBuffer);
  });

  app.get('/api/export/blueprint.md', requireAdmin, (_req, res) => {
    const markdown = buildBlueprintMarkdown();
    res.setHeader('Content-Type', 'text/markdown; charset=utf-8');
    res.setHeader('Content-Disposition', 'attachment; filename="han-seungyeon-portfolio-blueprint.md"');
    res.send(markdown);
  });

  app.post('/api/contact', async (req, res) => {
    const portfolio = readPortfolio();
    const emailStatus = getEmailConfigStatus(portfolio);
    if (!emailStatus.configured) {
      res.status(503).json({
        ok: false,
        configured: false,
        error:
          '이메일 발송 서비스가 아직 연결되지 않아 문의를 전송할 수 없습니다. 아래 연락처로 직접 문의해 주세요.',
      });
      return;
    }

    const name = typeof req.body?.name === 'string' ? req.body.name.trim() : '';
    const email = typeof req.body?.email === 'string' ? req.body.email.trim() : '';
    const subject = typeof req.body?.subject === 'string' ? req.body.subject.trim() : '';
    const message = typeof req.body?.message === 'string' ? req.body.message.trim() : '';

    if (!name || !email || !subject || !message) {
      res.status(400).json({ ok: false, error: '모든 필수 항목을 입력해 주세요.' });
      return;
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      res.status(400).json({ ok: false, error: '올바른 이메일 주소를 입력해 주세요.' });
      return;
    }

    try {
      const fromEmail =
        process.env.CONTACT_FROM_EMAIL?.trim() || 'Portfolio Inquiry <onboarding@resend.dev>';
      const resendRes = await fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${process.env.RESEND_API_KEY?.trim()}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          from: fromEmail,
          to: [emailStatus.recipientEmail],
          reply_to: email,
          subject: `[Portfolio Inquiry] ${subject}`,
          text: `문의자: ${name}\n이메일: ${email}\n제목: ${subject}\n\n${message}`,
        }),
      });

      if (!resendRes.ok) {
        const errBody = await resendRes.text();
        console.error('Resend API error:', resendRes.status, errBody);
        let parsedMsg = '';
        try {
          const parsed = JSON.parse(errBody) as { message?: string };
          parsedMsg = parsed.message || '';
        } catch {
          parsedMsg = errBody;
        }

        let userError = '이메일 서비스 전송 중 오류가 발생했습니다.';
        if (resendRes.status === 401 || /api key/i.test(parsedMsg)) {
          userError =
            '등록된 RESEND_API_KEY가 유효하지 않습니다. Secrets 설정에서 키 값을 다시 확인해 주세요.';
        } else if (
          resendRes.status === 403 &&
          /testing emails|own email|verify a domain/i.test(parsedMsg)
        ) {
          userError = `Resend 무료 테스트 발신(onboarding@resend.dev)은 Resend 가입 계정 이메일로만 발송할 수 있습니다. (${emailStatus.recipientEmail}로 받으려면 해당 주소로 Resend 계정을 생성하거나, Resend에서 도메인 인증 후 CONTACT_FROM_EMAIL을 설정해 주세요.)`;
        } else if (parsedMsg) {
          userError = `이메일 전송 오류 (${resendRes.status}): ${parsedMsg}`;
        }

        res.status(502).json({
          ok: false,
          error: userError,
        });
        return;
      }

      res.json({ ok: true, message: '문의 메시지가 정상적으로 전송되었습니다.' });
    } catch (error) {
      console.error('Contact send failed:', error);
      res.status(500).json({
        ok: false,
        error: '네트워크 오류로 인해 문의를 전송하지 못했습니다.',
      });
    }
  });

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
