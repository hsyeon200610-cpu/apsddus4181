import { useEffect, useRef, useState, type FormEvent } from 'react';
import { X } from 'lucide-react';

interface AdminLoginModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmitPassword: (password: string) => Promise<{ ok: boolean; error?: string }>;
}

export function AdminLoginModal({
  isOpen,
  onClose,
  onSubmitPassword,
}: AdminLoginModalProps) {
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const inputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (isOpen) {
      setPassword('');
      setError('');
      setTimeout(() => inputRef.current?.focus(), 60);
    }
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!password.trim()) {
      setError('비밀번호를 입력해 주세요.');
      return;
    }
    setSubmitting(true);
    setError('');
    const result = await onSubmitPassword(password);
    setSubmitting(false);
    if (!result.ok) {
      setError(result.error || '비밀번호가 일치하지 않습니다.');
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#302B27]/55 backdrop-blur-sm px-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="admin-login-title"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md bg-[#F0EEE9] border border-[#B5A38D]/60 p-8 sm:p-10 shadow-xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4">
          <div>
            <p className="font-sans-en text-[10px] tracking-[0.28em] uppercase text-[#817568]">
              Studio Archive Access
            </p>
            <h2
              id="admin-login-title"
              className="mt-2 font-display text-3xl text-[#302B27] tracking-wide"
            >
              Admin Sign In
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 text-[#817568] hover:text-[#302B27] transition-colors cursor-pointer"
            aria-label="닫기"
          >
            <X className="w-5 h-5" strokeWidth={1.4} />
          </button>
        </div>

        <p className="mt-4 font-serif-kr text-sm text-[#817568] leading-relaxed">
          사진 업로드, 작품 순서 변경, 프로젝트 및 프로필 편집을 위해 관리자 비밀번호를 입력해 주세요.
        </p>

        <form onSubmit={handleSubmit} className="mt-7 space-y-5">
          <div>
            <label
              htmlFor="admin-password-input"
              className="block font-sans-en text-[10px] tracking-[0.24em] uppercase text-[#817568] mb-2"
            >
              Password
            </label>
            <input
              ref={inputRef}
              id="admin-password-input"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••"
              autoComplete="current-password"
              className="w-full bg-transparent border-b border-[#B5A38D] py-2.5 text-[#302B27] font-sans-en tracking-[0.25em] placeholder:text-[#817568]/45 focus:outline-none focus:border-[#302B27] transition-colors"
            />
          </div>

          {error && (
            <p className="font-serif-kr text-xs text-[#7B3B32]" role="alert">
              {error}
            </p>
          )}

          <div className="pt-2 flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={onClose}
              className="px-5 py-2.5 font-sans-en text-[11px] tracking-[0.2em] uppercase text-[#817568] hover:text-[#302B27] transition-colors cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="px-6 py-2.5 bg-[#302B27] text-[#F0EEE9] font-sans-en text-[11px] tracking-[0.22em] uppercase hover:bg-[#302B27]/90 disabled:opacity-60 transition-colors cursor-pointer"
            >
              {submitting ? 'Verifying...' : 'Enter Studio'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
