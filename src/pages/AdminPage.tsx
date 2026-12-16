import { useRef, useState, type ChangeEvent, type DragEvent } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Check,
  Download,
  FileText,
  GripVertical,
  ImagePlus,
  LogOut,
  Plus,
  Save,
  Star,
  Trash2,
} from 'lucide-react';
import { MASTER_RECREATION_PROMPT } from '../data/recreationPrompt';
import {
  deleteUploadedFile,
  downloadBlueprintMarkdown,
  downloadProjectZip,
  savePortfolio,
  uploadOriginalPhoto,
} from '../services/portfolioService';
import type {
  PhotoItem,
  PortfolioData,
  ProjectItem,
  StorageStatus,
} from '../types/portfolio';
import type { AppRoute } from '../components/Header';

interface AdminPageProps {
  portfolio: PortfolioData;
  status: StorageStatus;
  adminToken: string | null;
  serverConnected: boolean;
  onPortfolioSaved: (updated: PortfolioData) => void;
  onLogout: () => void;
  onNavigate: (route: AppRoute) => void;
}

type AdminTab = 'projects' | 'hero' | 'about' | 'contact' | 'export';

export function AdminPage({
  portfolio,
  status,
  adminToken,
  serverConnected,
  onPortfolioSaved,
  onLogout,
  onNavigate,
}: AdminPageProps) {
  const [draft, setDraft] = useState<PortfolioData>(() =>
    JSON.parse(JSON.stringify(portfolio)) as PortfolioData
  );
  const [activeTab, setActiveTab] = useState<AdminTab>('projects');
  const [selectedProjectId, setSelectedProjectId] = useState<string>(
    () => portfolio.projects[0]?.id ?? ''
  );
  const [dirty, setDirty] = useState(false);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [exporting, setExporting] = useState<'zip' | 'md' | null>(null);
  const [notice, setNotice] = useState<{ type: 'success' | 'error'; text: string } | null>(
    null
  );
  const [draggedPhotoId, setDraggedPhotoId] = useState<string | null>(null);
  const [confirmDeleteProjectId, setConfirmDeleteProjectId] = useState<string | null>(null);

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const heroInputRef = useRef<HTMLInputElement | null>(null);
  const portraitInputRef = useRef<HTMLInputElement | null>(null);

  const activeProject =
    draft.projects.find((p) => p.id === selectedProjectId) ?? draft.projects[0] ?? null;

  const updateDraft = (updater: (prev: PortfolioData) => PortfolioData) => {
    setDraft((prev) => updater(prev));
    setDirty(true);
    setNotice(null);
  };

  const handleSave = async () => {
    setSaving(true);
    setNotice(null);
    try {
      const saved = await savePortfolio(draft, adminToken, serverConnected);
      setDraft(JSON.parse(JSON.stringify(saved)) as PortfolioData);
      onPortfolioSaved(saved);
      setDirty(false);
      setNotice({
        type: 'success',
        text: serverConnected
          ? '모든 변경 사항이 서버에 저장되었습니다.'
          : '로컬 미리보기 저장소에 변경 사항이 반영되었습니다.',
      });
    } catch (err) {
      setNotice({
        type: 'error',
        text: err instanceof Error ? err.message : '저장 중 오류가 발생했습니다.',
      });
    } finally {
      setSaving(false);
    }
  };

  const handleCreateProject = () => {
    const nextNum = String(draft.projects.length + 1).padStart(2, '0');
    const newId = `series-${Date.now()}`;
    const newProject: ProjectItem = {
      id: newId,
      number: nextNum,
      title: 'Untitled Series',
      year: String(new Date().getFullYear()),
      category: 'Fine Art Photography',
      description: '',
      coverPhotoId: null,
      photos: [],
    };
    updateDraft((prev) => ({
      ...prev,
      projects: [...prev.projects, newProject],
    }));
    setSelectedProjectId(newId);
  };

  const handleDeleteProject = async (projectId: string) => {
    const target = draft.projects.find((p) => p.id === projectId);
    if (target) {
      for (const photo of target.photos) {
        await deleteUploadedFile(photo.filename, adminToken, serverConnected);
      }
    }
    const remaining = draft.projects.filter((p) => p.id !== projectId);
    updateDraft((prev) => ({
      ...prev,
      projects: remaining,
    }));
    setConfirmDeleteProjectId(null);
    if (selectedProjectId === projectId) {
      setSelectedProjectId(remaining[0]?.id ?? '');
    }
  };

  const updateActiveProject = (patch: Partial<ProjectItem>) => {
    if (!activeProject) return;
    updateDraft((prev) => ({
      ...prev,
      projects: prev.projects.map((p) =>
        p.id === activeProject.id ? { ...p, ...patch } : p
      ),
    }));
  };

  const handleUploadProjectPhotos = async (files: FileList | File[]) => {
    if (!activeProject) return;
    const fileList = Array.from(files).filter((f) => f.type.startsWith('image/'));
    if (fileList.length === 0) return;

    setUploading(true);
    setNotice(null);
    try {
      const uploaded: PhotoItem[] = [];
      for (const file of fileList) {
        const item = await uploadOriginalPhoto(file, adminToken, serverConnected);
        uploaded.push(item);
      }
      updateDraft((prev) => ({
        ...prev,
        projects: prev.projects.map((p) => {
          if (p.id !== activeProject.id) return p;
          const merged = [...p.photos, ...uploaded];
          return {
            ...p,
            coverPhotoId: p.coverPhotoId ?? uploaded[0]?.id ?? null,
            photos: merged,
          };
        }),
      }));
      setNotice({
        type: 'success',
        text: `${uploaded.length}장의 원본 사진이 업로드되었습니다. 상단 "변경 사항 저장" 버튼을 눌러 확정하세요.`,
      });
    } catch (err) {
      setNotice({
        type: 'error',
        text: err instanceof Error ? err.message : '사진 업로드 중 오류가 발생했습니다.',
      });
    } finally {
      setUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const handlePhotoDropOnZone = async (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      await handleUploadProjectPhotos(e.dataTransfer.files);
    }
  };

  const reorderProjectPhotos = (sourceId: string, targetId: string) => {
    if (!activeProject || sourceId === targetId) return;
    const list = [...activeProject.photos];
    const fromIdx = list.findIndex((p) => p.id === sourceId);
    const toIdx = list.findIndex((p) => p.id === targetId);
    if (fromIdx < 0 || toIdx < 0) return;
    const [moved] = list.splice(fromIdx, 1);
    list.splice(toIdx, 0, moved);
    updateActiveProject({ photos: list });
  };

  const movePhotoStep = (index: number, delta: -1 | 1) => {
    if (!activeProject) return;
    const nextIdx = index + delta;
    if (nextIdx < 0 || nextIdx >= activeProject.photos.length) return;
    const list = [...activeProject.photos];
    const [moved] = list.splice(index, 1);
    list.splice(nextIdx, 0, moved);
    updateActiveProject({ photos: list });
  };

  const updatePhotoMeta = (photoId: string, patch: Partial<PhotoItem>) => {
    if (!activeProject) return;
    updateActiveProject({
      photos: activeProject.photos.map((photo) =>
        photo.id === photoId ? { ...photo, ...patch } : photo
      ),
    });
  };

  const deletePhoto = async (photo: PhotoItem) => {
    if (!activeProject) return;
    await deleteUploadedFile(photo.filename, adminToken, serverConnected);
    const nextPhotos = activeProject.photos.filter((p) => p.id !== photo.id);
    const nextCover =
      activeProject.coverPhotoId === photo.id
        ? nextPhotos[0]?.id ?? null
        : activeProject.coverPhotoId;
    updateActiveProject({
      photos: nextPhotos,
      coverPhotoId: nextCover,
    });
  };

  const handleUploadHero = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    try {
      const uploaded = await uploadOriginalPhoto(file, adminToken, serverConnected);
      updateDraft((prev) => ({ ...prev, heroPhoto: uploaded }));
    } catch (err) {
      setNotice({
        type: 'error',
        text: err instanceof Error ? err.message : '대표 사진 업로드에 실패했습니다.',
      });
    } finally {
      setUploading(false);
      if (heroInputRef.current) heroInputRef.current.value = '';
    }
  };

  const handleUploadPortrait = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    try {
      const uploaded = await uploadOriginalPhoto(file, adminToken, serverConnected);
      updateDraft((prev) => ({
        ...prev,
        about: { ...prev.about, portraitPhoto: uploaded },
      }));
    } catch (err) {
      setNotice({
        type: 'error',
        text: err instanceof Error ? err.message : '프로필 사진 업로드에 실패했습니다.',
      });
    } finally {
      setUploading(false);
      if (portraitInputRef.current) portraitInputRef.current.value = '';
    }
  };

  const allUploadedPhotos = draft.projects.flatMap((p) =>
    p.photos.map((photo) => ({ projectTitle: `${p.number}. ${p.title}`, photo }))
  );

  const handleDownloadZip = async () => {
    setExporting('zip');
    setNotice(null);
    const result = await downloadProjectZip(adminToken, serverConnected, draft);
    setExporting(null);
    if (result.ok) {
      setNotice({
        type: 'success',
        text: `${result.filename} 파일 다운로드를 시작했습니다.`,
      });
    } else {
      setNotice({
        type: 'error',
        text: result.error || 'ZIP 다운로드에 실패했습니다.',
      });
    }
  };

  const handleDownloadBlueprint = async () => {
    setExporting('md');
    setNotice(null);
    const result = await downloadBlueprintMarkdown(
      adminToken,
      serverConnected,
      MASTER_RECREATION_PROMPT
    );
    setExporting(null);
    if (result.ok) {
      setNotice({
        type: 'success',
        text: `${result.filename} 파일 다운로드를 시작했습니다.`,
      });
    } else {
      setNotice({
        type: 'error',
        text: result.error || '문서 다운로드에 실패했습니다.',
      });
    }
  };

  return (
    <div className="max-w-[1360px] mx-auto px-6 sm:px-10 lg:px-14 pt-12 pb-24">
      {/* Studio Top Bar */}
      <header className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 pb-8 border-b border-[#B5A38D]/40">
        <div>
          <p className="font-sans-en text-[10px] tracking-[0.28em] uppercase text-[#817568]">
            Studio Management
          </p>
          <h1 className="mt-2 font-display text-4xl sm:text-5xl text-[#302B27]">
            Archive Curation
          </h1>
          <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 font-serif-kr text-xs text-[#817568]">
            <span>저장 상태: {status.storageLabel}</span>
            <span aria-hidden="true">·</span>
            <span>
              이메일 문의:{' '}
              {status.emailConfigured
                ? `연결됨 (${status.emailProviderLabel})`
                : '미연결 (Contact 온라인 전송 비활성)'}
            </span>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={() => onNavigate({ page: 'home' })}
            className="px-4 py-2.5 border border-[#B5A38D]/60 text-[#302B27] hover:border-[#302B27] font-sans-en text-[10px] tracking-[0.2em] uppercase transition-colors cursor-pointer"
          >
            View Site
          </button>

          <button
            type="button"
            onClick={handleSave}
            disabled={saving || uploading}
            className={`inline-flex items-center gap-2 px-5 py-2.5 font-sans-en text-[10px] tracking-[0.22em] uppercase transition-colors cursor-pointer ${
              dirty
                ? 'bg-[#302B27] text-[#F0EEE9] hover:bg-[#302B27]/90'
                : 'bg-[#E4DACB] text-[#302B27] hover:bg-[#E4DACB]/80'
            }`}
          >
            <Save className="w-3.5 h-3.5" strokeWidth={1.5} />
            <span>{saving ? 'Saving...' : dirty ? '변경 사항 저장' : '저장됨'}</span>
          </button>

          <button
            type="button"
            onClick={onLogout}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 text-[#817568] hover:text-[#302B27] font-sans-en text-[10px] tracking-[0.2em] uppercase transition-colors cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5" strokeWidth={1.5} />
            <span>Log Out</span>
          </button>
        </div>
      </header>

      {notice && (
        <div
          role="status"
          className={`mt-6 p-4 border font-serif-kr text-sm ${
            notice.type === 'success'
              ? 'bg-[#E4DACB]/60 border-[#B5A38D] text-[#302B27]'
              : 'bg-[#F0EEE9] border-[#7B3B32] text-[#7B3B32]'
          }`}
        >
          {notice.text}
        </div>
      )}

      {/* Navigation Tabs */}
      <div className="mt-8 flex flex-wrap gap-6 border-b border-[#B5A38D]/30">
        {(
          [
            { id: 'projects', label: '작품 및 프로젝트' },
            { id: 'hero', label: '메인 대표 사진' },
            { id: 'about', label: '작가 소개 및 이력' },
            { id: 'contact', label: '연락처 설정' },
            { id: 'export', label: '소스 · 프롬프트 다운로드' },
          ] as Array<{ id: AdminTab; label: string }>
        ).map((tab) => {
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`pb-3 font-serif-kr text-sm border-b-2 transition-colors cursor-pointer ${
                active
                  ? 'border-[#302B27] text-[#302B27] font-medium'
                  : 'border-transparent text-[#817568] hover:text-[#302B27]'
              }`}
            >
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* TAB 1: PROJECTS & PHOTOGRAPHS */}
      {activeTab === 'projects' && (
        <div className="mt-10 grid grid-cols-1 lg:grid-cols-12 gap-10">
          {/* Left Project Selector */}
          <aside className="lg:col-span-4 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="font-sans-en text-[11px] tracking-[0.22em] uppercase text-[#817568]">
                Projects ({draft.projects.length})
              </h2>
              <button
                type="button"
                onClick={handleCreateProject}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 border border-[#302B27] text-[#302B27] hover:bg-[#302B27] hover:text-[#F0EEE9] font-serif-kr text-xs transition-colors cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" strokeWidth={1.5} />
                <span>새 프로젝트</span>
              </button>
            </div>

            <div className="space-y-2">
              {draft.projects.map((proj) => {
                const isSelected = proj.id === activeProject?.id;
                return (
                  <button
                    key={proj.id}
                    type="button"
                    onClick={() => setSelectedProjectId(proj.id)}
                    className={`w-full text-left p-4 border transition-colors cursor-pointer ${
                      isSelected
                        ? 'bg-[#E4DACB]/70 border-[#302B27]'
                        : 'bg-transparent border-[#B5A38D]/35 hover:border-[#B5A38D]'
                    }`}
                  >
                    <div className="flex items-baseline justify-between gap-2">
                      <span className="font-display text-xl text-[#302B27]">
                        {proj.number}. {proj.title}
                      </span>
                      <span className="font-sans-en text-[10px] tracking-[0.16em] text-[#817568] tabular-nums">
                        {proj.photos.length}장
                      </span>
                    </div>
                    <p className="mt-1 font-sans-en text-[10px] tracking-[0.16em] uppercase text-[#817568] truncate">
                      {proj.category}
                    </p>
                  </button>
                );
              })}
            </div>
          </aside>

          {/* Right Selected Project Editor */}
          <div className="lg:col-span-8 space-y-10">
            {activeProject ? (
              <>
                {/* Project Metadata Form */}
                <section className="p-6 sm:p-8 border border-[#B5A38D]/40 bg-[#E4DACB]/25 space-y-6">
                  <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-[#B5A38D]/30">
                    <h2 className="font-display text-2xl text-[#302B27]">
                      프로젝트 정보 수정
                    </h2>
                    {draft.projects.length > 1 && (
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteProjectId(activeProject.id)}
                        className="inline-flex items-center gap-1.5 text-xs font-serif-kr text-[#7B3B32] hover:underline cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" strokeWidth={1.5} />
                        <span>프로젝트 삭제</span>
                      </button>
                    )}
                  </div>

                  {confirmDeleteProjectId === activeProject.id && (
                    <div className="p-4 border border-[#7B3B32]/50 bg-[#F0EEE9] flex flex-wrap items-center justify-between gap-3">
                      <p className="font-serif-kr text-xs text-[#302B27]">
                        &ldquo;{activeProject.title}&rdquo; 프로젝트와 포함된 사진들을 삭제하시겠습니까?
                      </p>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteProjectId(null)}
                          className="px-3 py-1.5 text-xs font-serif-kr text-[#817568] cursor-pointer"
                        >
                          취소
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteProject(activeProject.id)}
                          className="px-3 py-1.5 text-xs font-serif-kr bg-[#7B3B32] text-[#F0EEE9] cursor-pointer"
                        >
                          삭제 확인
                        </button>
                      </div>
                    </div>
                  )}

                  <div className="grid grid-cols-1 sm:grid-cols-6 gap-5">
                    <div className="sm:col-span-1">
                      <label className="block font-serif-kr text-xs text-[#817568] mb-1.5">
                        번호
                      </label>
                      <input
                        type="text"
                        value={activeProject.number}
                        onChange={(e) => updateActiveProject({ number: e.target.value })}
                        className="w-full bg-[#F0EEE9] border border-[#B5A38D]/50 px-3 py-2 text-sm text-[#302B27]"
                      />
                    </div>
                    <div className="sm:col-span-3">
                      <label className="block font-serif-kr text-xs text-[#817568] mb-1.5">
                        프로젝트 제목
                      </label>
                      <input
                        type="text"
                        value={activeProject.title}
                        onChange={(e) => updateActiveProject({ title: e.target.value })}
                        className="w-full bg-[#F0EEE9] border border-[#B5A38D]/50 px-3 py-2 text-sm text-[#302B27]"
                      />
                    </div>
                    <div className="sm:col-span-2">
                      <label className="block font-serif-kr text-xs text-[#817568] mb-1.5">
                        제작 연도
                      </label>
                      <input
                        type="text"
                        value={activeProject.year}
                        onChange={(e) => updateActiveProject({ year: e.target.value })}
                        className="w-full bg-[#F0EEE9] border border-[#B5A38D]/50 px-3 py-2 text-sm text-[#302B27]"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block font-serif-kr text-xs text-[#817568] mb-1.5">
                      분류 (Category)
                    </label>
                    <input
                      type="text"
                      value={activeProject.category}
                      onChange={(e) => updateActiveProject({ category: e.target.value })}
                      className="w-full bg-[#F0EEE9] border border-[#B5A38D]/50 px-3 py-2 text-sm text-[#302B27]"
                    />
                  </div>

                  <div>
                    <label className="block font-serif-kr text-xs text-[#817568] mb-1.5">
                      작품 기획 의도 및 설명문
                    </label>
                    <textarea
                      rows={3}
                      value={activeProject.description}
                      onChange={(e) => updateActiveProject({ description: e.target.value })}
                      className="w-full bg-[#F0EEE9] border border-[#B5A38D]/50 px-3 py-2 font-serif-kr text-sm text-[#302B27]"
                    />
                  </div>
                </section>

                {/* Bulk Multi-Photo Upload */}
                <section>
                  <div
                    onDragOver={(e) => e.preventDefault()}
                    onDrop={handlePhotoDropOnZone}
                    className="border border-dashed border-[#B5A38D] bg-[#E4DACB]/20 p-8 text-center"
                  >
                    <ImagePlus
                      className="w-7 h-7 mx-auto text-[#817568]"
                      strokeWidth={1.3}
                    />
                    <p className="mt-3 font-serif-kr text-sm text-[#302B27]">
                      여러 장의 원본 사진을 이곳에 드래그하거나 선택하여 업로드하세요
                    </p>
                    <p className="mt-1 font-serif-kr text-xs text-[#817568]">
                      AI 보정·필터·임의 크롭 없이 업로드한 원본 비율과 화질 그대로 전시됩니다.
                    </p>
                    <input
                      ref={fileInputRef}
                      type="file"
                      accept="image/*"
                      multiple
                      onChange={(e) => {
                        if (e.target.files) {
                          void handleUploadProjectPhotos(e.target.files);
                        }
                      }}
                      className="hidden"
                    />
                    <button
                      type="button"
                      disabled={uploading}
                      onClick={() => fileInputRef.current?.click()}
                      className="mt-5 px-6 py-2.5 bg-[#302B27] text-[#F0EEE9] font-serif-kr text-xs tracking-wider hover:bg-[#302B27]/90 disabled:opacity-50 transition-colors cursor-pointer"
                    >
                      {uploading ? '원본 사진 업로드 중...' : '사진 파일 선택 (다중 선택 가능)'}
                    </button>
                  </div>
                </section>

                {/* Uploaded Photos Sequence (Drag & Drop Reordering + Metadata) */}
                <section className="space-y-4">
                  <div className="flex items-center justify-between">
                    <h3 className="font-serif-kr text-sm font-medium text-[#302B27]">
                      등록된 사진 목록 ({activeProject.photos.length}장)
                    </h3>
                    <span className="font-serif-kr text-xs text-[#817568]">
                      카드를 드래그하거나 화살표로 순서를 변경할 수 있습니다
                    </span>
                  </div>

                  {activeProject.photos.length === 0 ? (
                    <div className="p-10 border border-[#B5A38D]/30 text-center font-serif-kr text-sm text-[#817568]">
                      아직 업로드된 사진이 없습니다. 위 영역에서 사진을 추가해 주세요.
                    </div>
                  ) : (
                    <div className="space-y-4">
                      {activeProject.photos.map((photo, index) => {
                        const isCover = activeProject.coverPhotoId === photo.id;
                        const isHero = draft.heroPhoto?.id === photo.id;

                        return (
                          <div
                            key={photo.id}
                            draggable
                            onDragStart={() => setDraggedPhotoId(photo.id)}
                            onDragOver={(e) => e.preventDefault()}
                            onDrop={() => {
                              if (draggedPhotoId) {
                                reorderProjectPhotos(draggedPhotoId, photo.id);
                                setDraggedPhotoId(null);
                              }
                            }}
                            className="p-4 border border-[#B5A38D]/45 bg-[#F0EEE9] grid grid-cols-1 sm:grid-cols-12 gap-5 items-start"
                          >
                            {/* Original Ratio Preview */}
                            <div className="sm:col-span-4 bg-[#E4DACB]/40 p-2 flex items-center justify-center">
                              <img
                                src={photo.url}
                                alt={photo.alt || photo.title}
                                referrerPolicy="no-referrer"
                                className="max-h-56 w-auto h-auto object-contain block"
                              />
                            </div>

                            {/* Metadata & Actions */}
                            <div className="sm:col-span-8 space-y-3">
                              <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-[#B5A38D]/25">
                                <div className="flex items-center gap-2 text-xs text-[#817568]">
                                  <GripVertical
                                    className="w-4 h-4 cursor-grab"
                                    strokeWidth={1.5}
                                  />
                                  <span className="font-sans-en tabular-nums">
                                    #{String(index + 1).padStart(2, '0')} · {photo.width}×
                                    {photo.height}
                                  </span>
                                </div>

                                <div className="flex items-center gap-1.5">
                                  <button
                                    type="button"
                                    disabled={index === 0}
                                    onClick={() => movePhotoStep(index, -1)}
                                    className="p-1.5 border border-[#B5A38D]/40 text-[#302B27] disabled:opacity-30 cursor-pointer"
                                    aria-label="위로 이동"
                                  >
                                    <ArrowUp className="w-3.5 h-3.5" />
                                  </button>
                                  <button
                                    type="button"
                                    disabled={index === activeProject.photos.length - 1}
                                    onClick={() => movePhotoStep(index, 1)}
                                    className="p-1.5 border border-[#B5A38D]/40 text-[#302B27] disabled:opacity-30 cursor-pointer"
                                    aria-label="아래로 이동"
                                  >
                                    <ArrowDown className="w-3.5 h-3.5" />
                                  </button>
                                </div>
                              </div>

                              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                                <div>
                                  <label className="block font-serif-kr text-[11px] text-[#817568] mb-1">
                                    사진 제목
                                  </label>
                                  <input
                                    type="text"
                                    value={photo.title}
                                    onChange={(e) =>
                                      updatePhotoMeta(photo.id, { title: e.target.value })
                                    }
                                    className="w-full bg-transparent border border-[#B5A38D]/50 px-2.5 py-1.5 text-sm text-[#302B27]"
                                  />
                                </div>
                                <div>
                                  <label className="block font-serif-kr text-[11px] text-[#817568] mb-1">
                                    대체 텍스트 (Alt)
                                  </label>
                                  <input
                                    type="text"
                                    value={photo.alt}
                                    onChange={(e) =>
                                      updatePhotoMeta(photo.id, { alt: e.target.value })
                                    }
                                    className="w-full bg-transparent border border-[#B5A38D]/50 px-2.5 py-1.5 text-sm text-[#302B27]"
                                  />
                                </div>
                              </div>

                              <div>
                                <label className="block font-serif-kr text-[11px] text-[#817568] mb-1">
                                  사진 설명문 (캡션)
                                </label>
                                <input
                                  type="text"
                                  value={photo.caption}
                                  onChange={(e) =>
                                    updatePhotoMeta(photo.id, { caption: e.target.value })
                                  }
                                  placeholder="작품에 대한 간단한 메모나 설명"
                                  className="w-full bg-transparent border border-[#B5A38D]/50 px-2.5 py-1.5 font-serif-kr text-sm text-[#302B27]"
                                />
                              </div>

                              <div className="pt-2 flex flex-wrap items-center justify-between gap-3">
                                <div className="flex flex-wrap items-center gap-2">
                                  <button
                                    type="button"
                                    onClick={() =>
                                      updateActiveProject({ coverPhotoId: photo.id })
                                    }
                                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-serif-kr border transition-colors cursor-pointer ${
                                      isCover
                                        ? 'bg-[#302B27] text-[#F0EEE9] border-[#302B27]'
                                        : 'border-[#B5A38D]/60 text-[#302B27] hover:border-[#302B27]'
                                    }`}
                                  >
                                    {isCover ? (
                                      <Check className="w-3 h-3" />
                                    ) : (
                                      <Star className="w-3 h-3" />
                                    )}
                                    <span>
                                      {isCover ? '프로젝트 대표 사진' : '대표 사진으로 지정'}
                                    </span>
                                  </button>

                                  <button
                                    type="button"
                                    onClick={() =>
                                      updateDraft((prev) => ({
                                        ...prev,
                                        heroPhoto: photo,
                                      }))
                                    }
                                    className={`px-3 py-1.5 text-xs font-serif-kr border transition-colors cursor-pointer ${
                                      isHero
                                        ? 'bg-[#B5A38D] text-[#302B27] border-[#B5A38D]'
                                        : 'border-[#B5A38D]/60 text-[#817568] hover:text-[#302B27]'
                                    }`}
                                  >
                                    {isHero ? '메인 홈 대표 사진' : '홈 대표로 지정'}
                                  </button>
                                </div>

                                <button
                                  type="button"
                                  onClick={() => void deletePhoto(photo)}
                                  className="inline-flex items-center gap-1 text-xs font-serif-kr text-[#7B3B32] hover:underline cursor-pointer"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                  <span>삭제</span>
                                </button>
                              </div>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </section>
              </>
            ) : (
              <p className="font-serif-kr text-sm text-[#817568]">
                왼쪽에서 프로젝트를 선택하거나 새 프로젝트를 생성해 주세요.
              </p>
            )}
          </div>
        </div>
      )}

      {/* TAB 2: HOMEPAGE HERO */}
      {activeTab === 'hero' && (
        <div className="mt-10 grid grid-cols-1 lg:grid-cols-12 gap-12 items-start">
          <div className="lg:col-span-6 space-y-6">
            <h2 className="font-display text-3xl text-[#302B27]">
              메인 홈페이지 대표 사진
            </h2>
            <p className="font-serif-kr text-sm text-[#817568] leading-relaxed">
              첫 화면 오른쪽에 크게 전시되는 대표 사진입니다. 원본 비율 그대로 표시되며 사진 위에 어떠한 글자나 필터도 덧입히지 않습니다.
            </p>

            <div className="flex flex-wrap items-center gap-3">
              <input
                ref={heroInputRef}
                type="file"
                accept="image/*"
                onChange={handleUploadHero}
                className="hidden"
              />
              <button
                type="button"
                disabled={uploading}
                onClick={() => heroInputRef.current?.click()}
                className="px-5 py-2.5 bg-[#302B27] text-[#F0EEE9] font-serif-kr text-xs cursor-pointer"
              >
                {uploading ? '업로드 중...' : '새 대표 사진 업로드'}
              </button>
              {draft.heroPhoto && (
                <button
                  type="button"
                  onClick={() => updateDraft((prev) => ({ ...prev, heroPhoto: null }))}
                  className="px-4 py-2.5 border border-[#B5A38D] text-[#7B3B32] font-serif-kr text-xs cursor-pointer"
                >
                  대표 사진 비우기
                </button>
              )}
            </div>

            {allUploadedPhotos.length > 0 && (
              <div className="pt-6 border-t border-[#B5A38D]/30">
                <p className="font-serif-kr text-xs text-[#817568] mb-3">
                  또는 갤러리에 업로드된 작품 중 선택:
                </p>
                <div className="grid grid-cols-3 sm:grid-cols-4 gap-3">
                  {allUploadedPhotos.map(({ projectTitle, photo }) => {
                    const selected = draft.heroPhoto?.id === photo.id;
                    return (
                      <button
                        key={photo.id}
                        type="button"
                        onClick={() => updateDraft((prev) => ({ ...prev, heroPhoto: photo }))}
                        className={`p-1 border text-left transition-colors cursor-pointer ${
                          selected
                            ? 'border-[#302B27] bg-[#E4DACB]/70'
                            : 'border-[#B5A38D]/40 hover:border-[#302B27]'
                        }`}
                        title={`${projectTitle} - ${photo.title}`}
                      >
                        <img
                          src={photo.url}
                          alt={photo.alt || photo.title}
                          className="w-full h-24 object-contain bg-[#F0EEE9]"
                        />
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </div>

          <div className="lg:col-span-6">
            {draft.heroPhoto ? (
              <div className="p-4 border border-[#B5A38D]/40 bg-[#E4DACB]/25">
                <img
                  src={draft.heroPhoto.url}
                  alt={draft.heroPhoto.alt || 'Hero Preview'}
                  className="w-full h-auto block"
                />
              </div>
            ) : (
              <div className="aspect-[4/5] border border-[#B5A38D]/40 bg-[#E4DACB]/40 flex items-center justify-center font-serif-kr text-sm text-[#817568]">
                현재 임시 이미지 영역이 표시되고 있습니다.
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB 3: ABOUT & CV */}
      {activeTab === 'about' && (
        <div className="mt-10 space-y-12">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
            <div className="lg:col-span-4 space-y-4">
              <h2 className="font-serif-kr text-base font-medium text-[#302B27]">
                작가 프로필 사진
              </h2>
              {draft.about.portraitPhoto ? (
                <img
                  src={draft.about.portraitPhoto.url}
                  alt="작가 프로필"
                  className="w-full h-auto border border-[#B5A38D]/40"
                />
              ) : (
                <div className="aspect-[3/4] border border-[#B5A38D]/40 bg-[#E4DACB]/40 flex items-center justify-center font-serif-kr text-xs text-[#817568]">
                  프로필 사진 미등록
                </div>
              )}
              <div className="flex gap-2">
                <input
                  ref={portraitInputRef}
                  type="file"
                  accept="image/*"
                  onChange={handleUploadPortrait}
                  className="hidden"
                />
                <button
                  type="button"
                  onClick={() => portraitInputRef.current?.click()}
                  className="px-4 py-2 bg-[#302B27] text-[#F0EEE9] font-serif-kr text-xs cursor-pointer"
                >
                  프로필 사진 업로드
                </button>
                {draft.about.portraitPhoto && (
                  <button
                    type="button"
                    onClick={() =>
                      updateDraft((prev) => ({
                        ...prev,
                        about: { ...prev.about, portraitPhoto: null },
                      }))
                    }
                    className="px-3 py-2 border border-[#B5A38D] text-[#7B3B32] font-serif-kr text-xs cursor-pointer"
                  >
                    제거
                  </button>
                )}
              </div>
            </div>

            <div className="lg:col-span-8 space-y-4">
              <h2 className="font-serif-kr text-base font-medium text-[#302B27]">
                작가 소개 문구 (줄바꿈으로 문단 구분)
              </h2>
              <textarea
                rows={6}
                value={draft.about.statementParagraphs.join('\n\n')}
                onChange={(e) => {
                  const paragraphs = e.target.value
                    .split(/\n{2,}/)
                    .map((s) => s.trim())
                    .filter(Boolean);
                  updateDraft((prev) => ({
                    ...prev,
                    about: { ...prev.about, statementParagraphs: paragraphs },
                  }));
                }}
                className="w-full bg-[#F0EEE9] border border-[#B5A38D]/50 p-4 font-serif-kr text-sm text-[#302B27] leading-relaxed"
              />
            </div>
          </div>

          <div className="pt-8 border-t border-[#B5A38D]/35 grid grid-cols-1 md:grid-cols-2 gap-8">
            {draft.about.sections.map((section, sIdx) => (
              <div key={section.id} className="p-5 border border-[#B5A38D]/40 space-y-3">
                <div className="flex items-baseline justify-between">
                  <h3 className="font-serif-kr text-sm font-medium text-[#302B27]">
                    {section.titleKo}
                  </h3>
                  <span className="font-sans-en text-[10px] tracking-[0.2em] uppercase text-[#817568]">
                    {section.titleEn}
                  </span>
                </div>
                <textarea
                  rows={4}
                  value={section.items.join('\n')}
                  placeholder="한 줄에 하나의 이력 또는 역량을 입력하세요"
                  onChange={(e) => {
                    const nextItems = e.target.value
                      .split('\n')
                      .map((line) => line.trim())
                      .filter(Boolean);
                    updateDraft((prev) => ({
                      ...prev,
                      about: {
                        ...prev.about,
                        sections: prev.about.sections.map((sec, idx) =>
                          idx === sIdx ? { ...sec, items: nextItems } : sec
                        ),
                      },
                    }));
                  }}
                  className="w-full bg-[#F0EEE9] border border-[#B5A38D]/45 p-3 font-serif-kr text-xs text-[#302B27] leading-relaxed"
                />
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB 4: CONTACT INFO */}
      {activeTab === 'contact' && (
        <div className="mt-10 max-w-2xl space-y-6">
          <h2 className="font-display text-3xl text-[#302B27]">연락처 정보 관리</h2>
          <p className="font-serif-kr text-sm text-[#817568]">
            CONTACT 페이지 및 모든 페이지 하단 푸터에 노출되는 실제 연락처입니다. 입력하지 않은 항목은 비워진 상태로 표시됩니다.
          </p>

          <div className="space-y-5 pt-2">
            <div>
              <label className="block font-serif-kr text-xs text-[#817568] mb-1.5">
                이메일 주소
              </label>
              <input
                type="email"
                value={draft.contact.email}
                placeholder="photographer@example.com"
                onChange={(e) =>
                  updateDraft((prev) => ({
                    ...prev,
                    contact: { ...prev.contact, email: e.target.value },
                  }))
                }
                className="w-full bg-[#F0EEE9] border border-[#B5A38D]/50 px-3 py-2.5 text-sm text-[#302B27]"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
              <div>
                <label className="block font-serif-kr text-xs text-[#817568] mb-1.5">
                  인스타그램 아이디
                </label>
                <input
                  type="text"
                  value={draft.contact.instagramHandle}
                  placeholder="@handle"
                  onChange={(e) =>
                    updateDraft((prev) => ({
                      ...prev,
                      contact: { ...prev.contact, instagramHandle: e.target.value },
                    }))
                  }
                  className="w-full bg-[#F0EEE9] border border-[#B5A38D]/50 px-3 py-2.5 text-sm text-[#302B27]"
                />
              </div>
              <div>
                <label className="block font-serif-kr text-xs text-[#817568] mb-1.5">
                  인스타그램 링크 URL
                </label>
                <input
                  type="url"
                  value={draft.contact.instagramUrl}
                  placeholder="https://instagram.com/..."
                  onChange={(e) =>
                    updateDraft((prev) => ({
                      ...prev,
                      contact: { ...prev.contact, instagramUrl: e.target.value },
                    }))
                  }
                  className="w-full bg-[#F0EEE9] border border-[#B5A38D]/50 px-3 py-2.5 text-sm text-[#302B27]"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
              <div>
                <label className="block font-serif-kr text-xs text-[#817568] mb-1.5">
                  연락처
                </label>
                <input
                  type="text"
                  value={draft.contact.phone}
                  placeholder="연락처를 입력하세요"
                  onChange={(e) =>
                    updateDraft((prev) => ({
                      ...prev,
                      contact: { ...prev.contact, phone: e.target.value },
                    }))
                  }
                  className="w-full bg-[#F0EEE9] border border-[#B5A38D]/50 px-3 py-2.5 text-sm text-[#302B27]"
                />
              </div>
              <div>
                <label className="block font-serif-kr text-xs text-[#817568] mb-1.5">
                  활동 지역 (Location)
                </label>
                <input
                  type="text"
                  value={draft.contact.location}
                  onChange={(e) =>
                    updateDraft((prev) => ({
                      ...prev,
                      contact: { ...prev.contact, location: e.target.value },
                    }))
                  }
                  className="w-full bg-[#F0EEE9] border border-[#B5A38D]/50 px-3 py-2.5 text-sm text-[#302B27]"
                />
              </div>
            </div>
          </div>
        </div>
      )}

      {activeTab === 'export' && (
        <div className="mt-10 max-w-4xl space-y-8">
          <div>
            <h2 className="font-display text-3xl text-[#302B27]">
              프로젝트 파일 & 재현 프롬프트 다운로드
            </h2>
            <p className="mt-2 font-serif-kr text-sm text-[#817568] leading-relaxed">
              현재 사이트를 백업하거나 다른 환경/AI 빌더에서 100% 동일하게 다시 생성할 수 있도록 전체 소스 ZIP 압축 파일과 프롬프트·코드 통합 문서를 바로 내려받을 수 있습니다.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="p-6 border border-[#B5A38D]/50 bg-[#E4DACB]/30 flex flex-col justify-between gap-6">
              <div>
                <p className="font-sans-en text-[10px] tracking-[0.22em] uppercase text-[#817568]">
                  Complete Source Archive
                </p>
                <h3 className="mt-2 font-display text-2xl text-[#302B27]">
                  전체 소스 프로젝트 (.zip)
                </h3>
                <p className="mt-2 font-serif-kr text-xs sm:text-sm text-[#302B27]/80 leading-relaxed">
                  모든 프론트엔드·서버 코드, Netlify 배포 설정, 업로드된 원본 사진 데이터, 그리고 재현 프롬프트(`RECREATION_PROMPT.md`)가 하나의 ZIP 파일로 압축됩니다.
                </p>
              </div>
              <button
                type="button"
                disabled={exporting !== null}
                onClick={() => void handleDownloadZip()}
                className="inline-flex items-center justify-center gap-2 px-5 py-3 bg-[#302B27] text-[#F0EEE9] hover:bg-[#302B27]/90 disabled:opacity-50 font-sans-en text-[11px] tracking-[0.2em] uppercase transition-colors cursor-pointer"
              >
                <Download className="w-4 h-4" strokeWidth={1.5} />
                <span>
                  {exporting === 'zip'
                    ? 'Preparing ZIP...'
                    : serverConnected
                    ? 'Download Project ZIP'
                    : 'Download Local JSON'}
                </span>
              </button>
            </div>

            <div className="p-6 border border-[#B5A38D]/50 bg-[#F0EEE9] flex flex-col justify-between gap-6">
              <div>
                <p className="font-sans-en text-[10px] tracking-[0.22em] uppercase text-[#817568]">
                  Master Prompt & Code Blueprint
                </p>
                <h3 className="mt-2 font-display text-2xl text-[#302B27]">
                  재현 프롬프트 + 코드 통합본 (.md)
                </h3>
                <p className="mt-2 font-serif-kr text-xs sm:text-sm text-[#302B27]/80 leading-relaxed">
                  디자인·애니메이션·관리자·백엔드 규격을 담은 마스터 프롬프트와 전체 소스 코드가 한 파일에 정리된 Markdown 문서입니다.
                </p>
              </div>
              <button
                type="button"
                disabled={exporting !== null}
                onClick={() => void handleDownloadBlueprint()}
                className="inline-flex items-center justify-center gap-2 px-5 py-3 border border-[#302B27] text-[#302B27] hover:bg-[#302B27] hover:text-[#F0EEE9] disabled:opacity-50 font-sans-en text-[11px] tracking-[0.2em] uppercase transition-colors cursor-pointer"
              >
                <FileText className="w-4 h-4" strokeWidth={1.5} />
                <span>
                  {exporting === 'md'
                    ? 'Preparing Markdown...'
                    : 'Download Blueprint (.md)'}
                </span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
