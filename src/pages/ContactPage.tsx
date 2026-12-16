import { useState, type FormEvent } from 'react';
import { sendContactInquiry } from '../services/portfolioService';
import type { ContactData, StorageStatus } from '../types/portfolio';

interface ContactPageProps {
  contact: ContactData;
  status: StorageStatus;
}

export function ContactPage({ contact, status }: ContactPageProps) {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState<{
    type: 'success' | 'error';
    text: string;
  } | null>(null);

  const emailConfigured = status.emailConfigured;

  const instagramHref = contact.instagramUrl.trim()
    ? contact.instagramUrl.trim()
    : contact.instagramHandle.trim()
    ? `https://instagram.com/${contact.instagramHandle.replace(/^@/, '').trim()}`
    : '';

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!emailConfigured) {
      setFeedback({
        type: 'error',
        text: '이메일 발송 서비스가 연결되어 있지 않아 온라인 문의를 전송할 수 없습니다.',
      });
      return;
    }

    setSubmitting(true);
    setFeedback(null);
    const result = await sendContactInquiry({ name, email, subject, message });
    setSubmitting(false);

    if (result.ok) {
      setFeedback({
        type: 'success',
        text: result.message || '문의 메시지가 정상적으로 전송되었습니다.',
      });
      setName('');
      setEmail('');
      setSubject('');
      setMessage('');
    } else {
      setFeedback({
        type: 'error',
        text: result.error || '문의 전송에 실패했습니다.',
      });
    }
  };

  return (
    <div className="max-w-[1360px] mx-auto px-6 sm:px-10 lg:px-14 pt-14 pb-16">
      <header className="max-w-3xl pb-12 border-b border-[#B5A38D]/35">
        <p className="font-sans-en text-[10px] tracking-[0.3em] uppercase text-[#817568]">
          Photography & Creative Collaboration
        </p>
        <h1 className="mt-3 font-display text-5xl sm:text-6xl text-[#302B27] leading-[1.06] text-balance">
          Let&apos;s Create <br className="hidden sm:inline" />
          <span className="italic font-normal">Something Beautiful.</span>
        </h1>
      </header>

      <div className="mt-16 grid grid-cols-1 lg:grid-cols-12 gap-14 lg:gap-20 items-start">
        {/* Direct Contact Information */}
        <div className="lg:col-span-5 space-y-10">
          <p className="font-serif-kr text-[15px] text-[#302B27]/85 leading-[1.95]">
            화보 촬영, 브랜드 캠페인, 예술 협업 및 전시 관련 문의를 환영합니다. 아래 연락처 또는 문의 양식을 통해 편히 말씀 남겨주세요.
          </p>

          <dl className="space-y-8 pt-4 border-t border-[#B5A38D]/35">
            <div>
              <dt className="font-sans-en text-[10px] tracking-[0.26em] uppercase text-[#817568]">
                Email
              </dt>
              <dd className="mt-2 font-serif-kr text-base text-[#302B27]">
                {contact.email.trim() ? (
                  <a
                    href={`mailto:${contact.email.trim()}`}
                    className="hover:text-[#817568] border-b border-transparent hover:border-[#B5A38D] transition-colors pb-0.5"
                  >
                    {contact.email.trim()}
                  </a>
                ) : (
                  <span className="text-[#817568] text-sm">
                    이메일 미등록 (관리자 페이지에서 설정 가능)
                  </span>
                )}
              </dd>
            </div>

            <div>
              <dt className="font-sans-en text-[10px] tracking-[0.26em] uppercase text-[#817568]">
                Instagram
              </dt>
              <dd className="mt-2 font-serif-kr text-base text-[#302B27]">
                {instagramHref ? (
                  <a
                    href={instagramHref}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="hover:text-[#817568] border-b border-transparent hover:border-[#B5A38D] transition-colors pb-0.5"
                  >
                    {contact.instagramHandle.trim() || instagramHref}
                  </a>
                ) : (
                  <span className="text-[#817568] text-sm">
                    인스타그램 미등록 (관리자 페이지에서 설정 가능)
                  </span>
                )}
              </dd>
            </div>

            <div>
              <dt className="font-sans-en text-[10px] tracking-[0.26em] uppercase text-[#817568]">
                Contact
              </dt>
              <dd className="mt-2 font-serif-kr text-base text-[#302B27]">
                {contact.phone.trim() ? (
                  <span>{contact.phone.trim()}</span>
                ) : (
                  <span className="text-[#817568] text-sm">
                    연락처 미등록 (관리자 페이지에서 설정 가능)
                  </span>
                )}
              </dd>
            </div>

            {contact.location.trim() && (
              <div>
                <dt className="font-sans-en text-[10px] tracking-[0.26em] uppercase text-[#817568]">
                  Studio Base
                </dt>
                <dd className="mt-2 font-sans-en text-sm tracking-[0.06em] text-[#302B27]">
                  {contact.location.trim()}
                </dd>
              </div>
            )}
          </dl>
        </div>

        {/* Collaboration Inquiry Form */}
        <div className="lg:col-span-7 lg:pl-6">
          {!emailConfigured && (
            <div className="mb-8 p-5 bg-[#E4DACB]/55 border border-[#B5A38D]/60">
              <p className="font-sans-en text-[10px] tracking-[0.24em] uppercase text-[#817568]">
                Email Dispatch Configuration
              </p>
              <p className="mt-2 font-serif-kr text-sm text-[#302B27]/90 leading-relaxed">
                수신 이메일 주소({contact.email.trim() || status.emailRecipient || 'apsddus4181@gmail.com'})가 연결되어 있습니다. 현재 이메일 발송 서비스 API 키(`RESEND_API_KEY`)가 서버에 등록되어 있지 않아 온라인 폼 전송은 비활성화되어 있으며, 왼쪽 이메일 주소를 클릭하여 바로 메일을 보내실 수 있습니다.
              </p>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-8">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-8">
              <div>
                <label
                  htmlFor="contact-name"
                  className="block font-sans-en text-[10px] tracking-[0.24em] uppercase text-[#817568] mb-2"
                >
                  문의자 이름 · Name
                </label>
                <input
                  id="contact-name"
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  disabled={!emailConfigured}
                  required
                  placeholder="성함을 입력해 주세요"
                  className="w-full bg-transparent border-b border-[#B5A38D]/70 py-3 font-serif-kr text-sm text-[#302B27] placeholder:text-[#817568]/50 focus:outline-none focus:border-[#302B27] disabled:opacity-50 transition-colors"
                />
              </div>

              <div>
                <label
                  htmlFor="contact-email"
                  className="block font-sans-en text-[10px] tracking-[0.24em] uppercase text-[#817568] mb-2"
                >
                  문의자 이메일 · Email
                </label>
                <input
                  id="contact-email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  disabled={!emailConfigured}
                  required
                  placeholder="reply@example.com"
                  className="w-full bg-transparent border-b border-[#B5A38D]/70 py-3 font-sans-en text-sm text-[#302B27] placeholder:text-[#817568]/50 focus:outline-none focus:border-[#302B27] disabled:opacity-50 transition-colors"
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="contact-subject"
                className="block font-sans-en text-[10px] tracking-[0.24em] uppercase text-[#817568] mb-2"
              >
                문의 제목 · Subject
              </label>
              <input
                id="contact-subject"
                type="text"
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                disabled={!emailConfigured}
                required
                placeholder="촬영 또는 협업 프로젝트의 주제를 입력해 주세요"
                className="w-full bg-transparent border-b border-[#B5A38D]/70 py-3 font-serif-kr text-sm text-[#302B27] placeholder:text-[#817568]/50 focus:outline-none focus:border-[#302B27] disabled:opacity-50 transition-colors"
              />
            </div>

            <div>
              <label
                htmlFor="contact-message"
                className="block font-sans-en text-[10px] tracking-[0.24em] uppercase text-[#817568] mb-2"
              >
                문의 내용 · Message
              </label>
              <textarea
                id="contact-message"
                rows={5}
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                disabled={!emailConfigured}
                required
                placeholder="촬영 일정, 콘셉트, 레퍼런스 등 자세한 내용을 남겨주세요"
                className="w-full bg-transparent border-b border-[#B5A38D]/70 py-3 font-serif-kr text-sm text-[#302B27] placeholder:text-[#817568]/50 focus:outline-none focus:border-[#302B27] disabled:opacity-50 transition-colors resize-y"
              />
            </div>

            {feedback && (
              <div
                role="status"
                className={`p-4 border font-serif-kr text-sm ${
                  feedback.type === 'success'
                    ? 'bg-[#E4DACB]/60 border-[#B5A38D] text-[#302B27]'
                    : 'bg-[#F0EEE9] border-[#7B3B32]/50 text-[#7B3B32]'
                }`}
              >
                {feedback.text}
              </div>
            )}

            <div className="pt-2">
              <button
                type="submit"
                disabled={!emailConfigured || submitting}
                className="px-8 py-3.5 bg-[#302B27] text-[#F0EEE9] font-sans-en text-[11px] tracking-[0.24em] uppercase hover:bg-[#302B27]/90 disabled:bg-[#817568]/35 disabled:text-[#302B27]/50 disabled:cursor-not-allowed transition-colors cursor-pointer"
              >
                {submitting
                  ? 'Sending...'
                  : emailConfigured
                  ? 'Send Message'
                  : 'Send Message (Email Service Required)'}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
