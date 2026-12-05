import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
  ShieldCheck,
  Mail,
  FileText,
  Sparkles,
  Send,
  AlertTriangle,
  Scale,
  CheckCircle2,
  ExternalLink,
  ArrowLeft,
  ArrowRight,
  Globe,
  Lock,
} from 'lucide-react';
import { Language, LegalPageType } from '../types';
import { translations } from '../translations';
import { SEOManager, getSiteDomain } from '../utils/seo';

interface LegalPageProps {
  type: LegalPageType;
  lang: Language;
}

const LEGAL_ROUTE_TABS: Array<{ type: LegalPageType; path: string }> = [
  { type: 'privacy', path: '/privacy-policy' },
  { type: 'terms', path: '/terms' },
  { type: 'about', path: '/about' },
  { type: 'contact', path: '/contact' },
  { type: 'dmca', path: '/dmca' },
];

export const LegalPage: React.FC<LegalPageProps> = ({ type, lang }) => {
  const [contactSubmitted, setContactSubmitted] = useState(false);
  const [contactFormData, setContactFormData] = useState({
    name: '',
    email: '',
    subject: 'general',
    message: '',
  });

  const t = translations[lang];
  const siteDomain = getSiteDomain();

  useEffect(() => {
    SEOManager.updateLegalPageSEO(type, lang);
    try {
      window.scrollTo({ top: 0, behavior: 'instant' });
    } catch {
      window.scrollTo(0, 0);
    }
  }, [type, lang]);

  const handleContactSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!contactFormData.name.trim() || !contactFormData.email.trim() || !contactFormData.message.trim()) {
      return;
    }
    setContactSubmitted(true);
  };

  const resetContactForm = () => {
    setContactSubmitted(false);
    setContactFormData({
      name: '',
      email: '',
      subject: 'general',
      message: '',
    });
  };

  const getTabLabel = (tabType: LegalPageType): string => {
    switch (tabType) {
      case 'privacy':
        return t.privacyPolicy;
      case 'terms':
        return t.termsOfService;
      case 'about':
        return t.aboutUs;
      case 'contact':
        return t.contactUs;
      case 'dmca':
        return t.dmcaPolicy;
    }
  };

  const renderPageContent = () => {
    switch (type) {
      case 'about':
        return (
          <article className="space-y-6 text-sm text-neutral-300 leading-relaxed">
            <div className="flex items-start gap-4 pb-6 border-b border-[#242736]">
              <div className="p-3 rounded-2xl bg-cyan-500/10 border border-cyan-500/30 text-cyan-400 shrink-0">
                <Sparkles className="w-6 h-6" />
              </div>
              <div>
                <h1 className="text-2xl sm:text-3xl font-black text-white tracking-tight">
                  {lang === 'ar' ? 'من نحن — ديسك سبيس 4K' : 'About DeskSpace4K'}
                </h1>
                <p className="text-xs sm:text-sm text-neutral-400 mt-1">
                  {lang === 'ar'
                    ? 'المنصة الرائدة في تنسيق وتقديم خلفيات الشاشة فائقة الدقة 4K وخلفيات الحركة الحية'
                    : 'The curated editorial and technical platform for native 3840×2160 Ultra HD wallpapers and 60 FPS live loops'}
                </p>
              </div>
            </div>

            <p>
              {lang === 'ar'
                ? 'تأسست منصة ديسك سبيس 4K (DeskSpace4K) لتلبية المعايير البصرية الدقيقة للمبرمجين، والمصممين الرقميين، وعشاق الألعاب، ومستخدمي شاشات OLED و IPS فائقة الدقة الذين يبحثون عن خلفيات أصلية بنقاء 4K و Ultra HD دون ضغط جائر أو علامات مائية مزعجة.'
                : 'DeskSpace4K was built to serve software engineers, digital designers, competitive gamers, and multi-monitor workstation builders operating on native 4K UHD, OLED, and high-DPI displays who expect razor-sharp imagery without aggressive compression artifacts or deceptive watermarks.'}
            </p>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="p-5 rounded-2xl bg-[#13151D] border border-[#252838] space-y-2">
                <h2 className="font-bold text-cyan-400 text-sm flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 shrink-0" />
                  <span>{lang === 'ar' ? 'معايرة أصلية بدقة 3840×2160' : 'Verified 3840×2160 Ultra HD Fidelity'}</span>
                </h2>
                <p className="text-neutral-400 text-xs leading-relaxed">
                  {lang === 'ar'
                    ? 'يتم مراجعة كل خلفية في المكتبة للتأكد من نقاء البكسلات وتدرجات الألوان سواء لشاشات سطح المكتب (16:9 و 21:9) أو لشاشات الهواتف الذكية العمودية (9:16).'
                    : 'Every wallpaper in our catalog is curated for true subpixel clarity, deep dynamic range contrast, and clean composition across 16:9 widescreen, 21:9 ultrawide, and 9:16 vertical AMOLED smartphone panels.'}
                </p>
              </div>

              <div className="p-5 rounded-2xl bg-[#13151D] border border-[#252838] space-y-2">
                <h2 className="font-bold text-purple-400 text-sm flex items-center gap-2">
                  <Sparkles className="w-4 h-4 shrink-0" />
                  <span>{lang === 'ar' ? 'معالجة ذكية مباشرة في المتصفح' : 'Client-Side HTML5 Canvas Resizing'}</span>
                </h2>
                <p className="text-neutral-400 text-xs leading-relaxed">
                  {lang === 'ar'
                    ? 'نوفر محرك تحجيم واقتطاع يعمل مباشرة داخل متصفحك لإنتاج قياسات 4K و 2K و Full HD و Ultrawide والهواتف الذكية فوراً دون إرسال أي بيانات خاصة.'
                    : 'Our built-in browser canvas engine prepares pixel-accurate crops for 4K, 2K Quad HD, Full HD, 21:9 Ultrawide, and 9:16 mobile lock screens locally on your device with zero external redirects.'}
                </p>
              </div>
            </div>

            <div className="p-5 rounded-2xl bg-[#13151D] border border-[#242736] space-y-3">
              <h2 className="font-bold text-white text-sm">
                {lang === 'ar' ? 'المعايير التحريرية والتقنية للمنصة' : 'Editorial & Technical Standards'}
              </h2>
              <ul className="list-disc list-inside space-y-2 text-neutral-400 text-xs sm:text-sm">
                <li>
                  {lang === 'ar'
                    ? 'تجربة تصفح نظيفة وسريعة خالية تماماً من النوافذ المنبثقة الخادعة أو أزرار التحميل الوهمية.'
                    : 'Clean, predictable user navigation free from deceptive popups, fake download triggers, or hidden redirects.'}
                </li>
                <li>
                  {lang === 'ar'
                    ? 'مجلة تقنية متخصصة (DeskSpace Journal) تنشر أبحاثاً وإرشادات عملية حول صحة العين، معايرة الألوان، وأداء الخلفيات الحية.'
                    : 'Original technical journalism in the DeskSpace Journal covering monitor optics, GPU/VRAM benchmarks, aspect-ratio mastery, and multi-display organization.'}
                </li>
                <li>
                  {lang === 'ar'
                    ? 'دعم كامل للغتين العربية والإنجليزية مع تخطيط متكامل للاتجاهين RTL و LTR واحترام صارم لحقوق الملكية الفكرية.'
                    : 'Full bilingual publishing in English and Arabic (LTR/RTL) paired with prompt intellectual property and DMCA compliance.'}
                </li>
              </ul>
            </div>

            <div className="pt-2 flex flex-wrap gap-3">
              <Link
                to="/journal"
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-cyan-500/15 hover:bg-cyan-500/25 border border-cyan-500/30 text-cyan-300 text-xs font-bold transition-colors"
              >
                <span>{lang === 'ar' ? 'تصفح مقالات المجلة التقنية' : 'Explore DeskSpace Journal'}</span>
                {lang === 'ar' ? <ArrowLeft className="w-3.5 h-3.5" /> : <ArrowRight className="w-3.5 h-3.5" />}
              </Link>
              <Link
                to="/contact"
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#1B1E2A] hover:bg-[#242838] border border-[#2D3144] text-neutral-200 text-xs font-bold transition-colors"
              >
                <Mail className="w-3.5 h-3.5 text-cyan-400" />
                <span>{t.contactUs}</span>
              </Link>
            </div>
          </article>
        );

      case 'contact':
        return (
          <article className="space-y-6 text-sm text-neutral-300">
            <div className="flex items-start gap-4 pb-6 border-b border-[#242736]">
              <div className="p-3 rounded-2xl bg-purple-500/10 border border-purple-500/30 text-purple-400 shrink-0">
                <Mail className="w-6 h-6" />
              </div>
              <div>
                <h1 className="text-2xl sm:text-3xl font-black text-white tracking-tight">
                  {t.contactUs}
                </h1>
                <p className="text-xs sm:text-sm text-neutral-400 mt-1">
                  {lang === 'ar'
                    ? 'تواصل مباشرة مع فريق التحرير والدعم الفني أو لإرسال طلبات حقوق الملكية (DMCA)'
                    : 'Reach the DeskSpace4K editorial, technical support, partnership, or copyright compliance team'}
                </p>
              </div>
            </div>

            {/* Official Contact Channels */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="p-4 rounded-2xl bg-[#13151D] border border-[#252838] space-y-1.5">
                <div className="text-xs font-bold text-neutral-400 uppercase tracking-wider">
                  {lang === 'ar' ? 'البريد الرسمي للدعم العام والشراكات' : 'Official Support & Editorial Email'}
                </div>
                <a
                  href="mailto:support@deskspace4k.com"
                  className="text-sm font-mono font-bold text-cyan-400 hover:text-cyan-300 underline inline-block"
                >
                  support@deskspace4k.com
                </a>
                <p className="text-xs text-neutral-400">
                  {lang === 'ar' ? 'الرد خلال 24 ساعة عمل تقريباً.' : 'Typical editorial response within 24 business hours.'}
                </p>
              </div>

              <div className="p-4 rounded-2xl bg-[#13151D] border border-[#252838] space-y-1.5">
                <div className="text-xs font-bold text-neutral-400 uppercase tracking-wider">
                  {lang === 'ar' ? 'بريد وكيل حقوق النشر (DMCA)' : 'Copyright & DMCA Compliance'}
                </div>
                <a
                  href="mailto:dmca@deskspace4k.com"
                  className="text-sm font-mono font-bold text-amber-400 hover:text-amber-300 underline inline-block"
                >
                  dmca@deskspace4k.com
                </a>
                <p className="text-xs text-neutral-400">
                  {lang === 'ar'
                    ? 'معالجة أولوية لبلاغات حقوق الملكية خلال 24-48 ساعة.'
                    : 'Priority takedown & rights verification within 24–48 hours.'}
                </p>
              </div>
            </div>

            {contactSubmitted ? (
              <div className="p-8 text-center rounded-2xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-300 space-y-3">
                <CheckCircle2 className="w-12 h-12 mx-auto text-emerald-400" />
                <h2 className="font-bold text-lg text-white">{t.contactFormSuccess}</h2>
                <p className="text-xs sm:text-sm text-neutral-300 max-w-md mx-auto leading-relaxed">
                  {t.contactFormSuccessDesc}
                </p>
                <div className="pt-3 flex flex-wrap items-center justify-center gap-3">
                  <button
                    type="button"
                    onClick={resetContactForm}
                    className="px-4 py-2.5 rounded-xl bg-emerald-500/20 hover:bg-emerald-500/30 text-emerald-200 text-xs font-bold transition-colors cursor-pointer"
                  >
                    {lang === 'ar' ? 'إرسال رسالة أخرى' : 'Send Another Message'}
                  </button>
                  <a
                    href={`mailto:support@deskspace4k.com?subject=${encodeURIComponent(`[DeskSpace4K] ${contactFormData.subject}`)}&body=${encodeURIComponent(contactFormData.message)}`}
                    className="px-4 py-2.5 rounded-xl bg-[#181B26] hover:bg-[#222638] border border-[#2D3248] text-cyan-300 text-xs font-bold transition-colors"
                  >
                    {lang === 'ar' ? 'فتح في تطبيق البريد' : 'Open in Mail App'}
                  </a>
                </div>
              </div>
            ) : (
              <form
                onSubmit={handleContactSubmit}
                className="p-5 sm:p-6 rounded-2xl bg-[#13151D] border border-[#252838] space-y-4"
              >
                <h2 className="text-base font-bold text-white">
                  {lang === 'ar' ? 'نموذج التواصل المباشر' : 'Direct Inquiry Form'}
                </h2>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label htmlFor="contact-name" className="block text-xs font-semibold text-neutral-300 mb-1.5">
                      {t.contactFormName} <span className="text-rose-400">*</span>
                    </label>
                    <input
                      id="contact-name"
                      type="text"
                      required
                      value={contactFormData.name}
                      onChange={(e) => setContactFormData({ ...contactFormData, name: e.target.value })}
                      placeholder={lang === 'ar' ? 'مثال: فيصل العتيبي' : 'e.g. Alex Henderson'}
                      className="w-full px-3.5 py-2.5 rounded-xl bg-[#0E1017] border border-[#272B3C] text-white text-xs sm:text-sm placeholder:text-neutral-500 focus:outline-none focus:border-cyan-500 transition-colors"
                    />
                  </div>

                  <div>
                    <label htmlFor="contact-email" className="block text-xs font-semibold text-neutral-300 mb-1.5">
                      {t.contactFormEmail} <span className="text-rose-400">*</span>
                    </label>
                    <input
                      id="contact-email"
                      type="email"
                      required
                      value={contactFormData.email}
                      onChange={(e) => setContactFormData({ ...contactFormData, email: e.target.value })}
                      placeholder="name@domain.com"
                      className="w-full px-3.5 py-2.5 rounded-xl bg-[#0E1017] border border-[#272B3C] text-white text-xs sm:text-sm placeholder:text-neutral-500 focus:outline-none focus:border-cyan-500 transition-colors"
                    />
                  </div>
                </div>

                <div>
                  <label htmlFor="contact-subject" className="block text-xs font-semibold text-neutral-300 mb-1.5">
                    {t.contactFormSubject} <span className="text-rose-400">*</span>
                  </label>
                  <select
                    id="contact-subject"
                    value={contactFormData.subject}
                    onChange={(e) => setContactFormData({ ...contactFormData, subject: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-[#0E1017] border border-[#272B3C] text-white text-xs sm:text-sm focus:outline-none focus:border-cyan-500 transition-colors"
                  >
                    <option value="general">{t.contactFormSubjectGeneral}</option>
                    <option value="dmca">{t.contactFormSubjectDMCA}</option>
                    <option value="submission">{t.contactFormSubjectSubmission}</option>
                    <option value="business">{t.contactFormSubjectBusiness}</option>
                    <option value="bug">{t.contactFormSubjectBug}</option>
                  </select>
                </div>

                <div>
                  <label htmlFor="contact-message" className="block text-xs font-semibold text-neutral-300 mb-1.5">
                    {t.contactFormMessage} <span className="text-rose-400">*</span>
                  </label>
                  <textarea
                    id="contact-message"
                    rows={5}
                    required
                    value={contactFormData.message}
                    onChange={(e) => setContactFormData({ ...contactFormData, message: e.target.value })}
                    placeholder={
                      lang === 'ar'
                        ? 'يرجى كتابة تفاصيل استفسارك أو رابط/معرّف الخلفية المحددة...'
                        : 'Provide complete details regarding your inquiry, wallpaper ID, or request...'
                    }
                    className="w-full px-3.5 py-2.5 rounded-xl bg-[#0E1017] border border-[#272B3C] text-white text-xs sm:text-sm placeholder:text-neutral-500 focus:outline-none focus:border-cyan-500 transition-colors resize-y"
                  />
                </div>

                <button
                  type="submit"
                  className="w-full sm:w-auto px-6 py-3 rounded-xl font-bold text-xs sm:text-sm bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-400 hover:to-blue-500 text-black shadow-md flex items-center justify-center gap-2 cursor-pointer transition-all active:scale-[0.99]"
                >
                  <Send className="w-4 h-4" />
                  <span>{t.contactFormSend}</span>
                </button>
              </form>
            )}
          </article>
        );

      case 'privacy':
        return (
          <article className="space-y-5 text-sm text-neutral-300 leading-relaxed">
            <div className="flex items-start gap-4 pb-6 border-b border-[#242736]">
              <div className="p-3 rounded-2xl bg-cyan-500/10 border border-cyan-500/30 text-cyan-400 shrink-0">
                <ShieldCheck className="w-6 h-6" />
              </div>
              <div>
                <h1 className="text-2xl sm:text-3xl font-black text-white tracking-tight">
                  {t.privacyPolicy}
                </h1>
                <p className="text-xs sm:text-sm text-neutral-400 mt-1">
                  {lang === 'ar'
                    ? 'متوافقة مع متطلبات Google AdSense ولائحة GDPR وقانون CCPA لعام 2026'
                    : 'Compliant with Google AdSense Publisher Policies, GDPR, CCPA/CPRA, and COPPA'}
                </p>
              </div>
            </div>

            <div className="p-3.5 rounded-xl bg-[#13151D] border border-[#242736] text-xs text-neutral-400 flex flex-wrap items-center justify-between gap-2">
              <span>
                <strong className="text-white">{lang === 'ar' ? 'آخر تحديث:' : 'Last Updated:'}</strong>{' '}
                {lang === 'ar' ? 'نوفمبر 2026' : 'November 2026'}
              </span>
              <span className="font-mono text-cyan-400">{siteDomain}</span>
            </div>

            <p>
              {lang === 'ar'
                ? `في منصة ديسك سبيس 4K (${siteDomain})، نضع خصوصية الزوار وأمن بياناتهم على رأس أولوياتنا. توضح سياسة الخصوصية هذه كيفية التعامل مع السجلات التقنية وملفات تعريف الارتباط وتفضيلات المتصفح والخدمات الإعلانية التابعة لأطراف ثالثة مثل Google AdSense.`
                : `At DeskSpace4K (${siteDomain}), protecting visitor privacy is fundamental. This Privacy Policy explains what technical and preference data is collected or stored when you browse our wallpaper catalog and articles, and how third-party partners such as Google AdSense operate on the platform.`}
            </p>

            <section className="space-y-2 pt-2">
              <h2 className="font-bold text-cyan-400 text-base">
                {lang === 'ar' ? '1. ملفات السجل القياسية وتحليلات الأداء' : '1. Standard Server Log Files'}
              </h2>
              <p>
                {lang === 'ar'
                  ? 'تتبع خوادم الويب الإجراءات القياسية عبر ملفات السجل (Log Files) التي تسجل عناوين بروتوكول الإنترنت (IP)، ونوع المتصفح، ومزود خدمة الإنترنت، والطوابع الزمنية، وصفحات الإحالة/الخروج. تُستخدم هذه البيانات حصرياً لضمان استقرار الخادم، ومنع الهجمات الآلية، وتحليل إحصاءات التصفح الإجمالية دون ربطها بهوية شخصية.'
                  : 'DeskSpace4K follows standard web hosting procedures using log files. Recorded technical telemetry may include Internet Protocol (IP) addresses, browser type, Internet Service Provider (ISP), timestamps, referring/exit pages, and aggregate request counts. This data is used strictly to maintain security, prevent abusive scraping, and administer platform performance.'}
              </p>
            </section>

            <section className="space-y-2.5 pt-2">
              <h2 className="font-bold text-cyan-400 text-base">
                {lang === 'ar' ? '2. ملفات تعريف الارتباط وإعلانات Google AdSense' : '2. Cookies, LocalStorage & Google AdSense'}
              </h2>
              <p>
                {lang === 'ar'
                  ? 'يستخدم الموقع مساحة التخزين المحلية (LocalStorage) وملفات تعريف الارتباط لحفظ تفضيلاتك مثل اللغة المختارة (العربية أو الإنجليزية)، قائمة المفضلة، وتاريخ البحث الأخير. كما نستخدم شبكة Google AdSense لعرض الإعلانات؛ حيث تستخدم Google، بصفتها مزوداً خارجياً، ملفات تعريف الارتباط (بما في ذلك ملف DART) لعرض إعلانات ملائمة استناداً إلى زيارات المستخدمين لهذا الموقع ومواقع أخرى على الإنترنت.'
                  : 'DeskSpace4K uses browser LocalStorage and essential cookies to remember your language preference (English or Arabic), favorites list, and recent search queries. In addition, Google acts as a third-party advertising vendor on our site and uses cookies—including DoubleClick DART cookies—to serve ads based on a user’s prior visits to this website or other websites across the Internet.'}
              </p>
              <div className="bg-[#13151D] p-4 rounded-xl border border-[#252838] text-xs space-y-1.5">
                <div className="font-bold text-white flex items-center gap-1.5">
                  <Lock className="w-3.5 h-3.5 text-cyan-400" />
                  <span>{lang === 'ar' ? 'خيارات التحكم وإلغاء الإعلانات المخصصة:' : 'Managing & Opting Out of Personalized Ads:'}</span>
                </div>
                <p className="text-neutral-300">
                  {lang === 'ar'
                    ? 'يمكنك في أي وقت تعطيل الإعلانات المخصصة من خلال إعدادات إعلانات Google: '
                    : 'Visitors may opt out of personalized advertising by visiting Google Ads Settings at '}
                  <a
                    href="https://adssettings.google.com"
                    target="_blank"
                    rel="noreferrer"
                    className="text-cyan-400 underline font-mono inline-flex items-center gap-1"
                  >
                    <span>adssettings.google.com</span>
                    <ExternalLink className="w-3 h-3" />
                  </a>
                  {lang === 'ar'
                    ? ' أو عبر مبادرة الإعلان على الشبكة www.aboutads.info.'
                    : ' or through the Digital Advertising Alliance portal at www.aboutads.info.'}
                </p>
              </div>
            </section>

            <section className="space-y-2 pt-2">
              <h2 className="font-bold text-cyan-400 text-base">
                {lang === 'ar' ? '3. حقوق حماية البيانات الأوروبية (GDPR)' : '3. GDPR Data Protection Rights (EEA/UK)'}
              </h2>
              <p>
                {lang === 'ar'
                  ? 'يحق للمستخدمين في المنطقة الاقتصادية الأوروبية والمملكة المتحدة طلب الوصول إلى أي بيانات متعلقة بهم، أو تصحيحها، أو حذفها نهائياً، أو تقييد معالجتها. يمكنك ممارسة هذه الحقوق مجاناً عبر مراسلتنا في أي وقت.'
                  : 'Residents of the European Economic Area and United Kingdom hold the right to access, rectify, erase, restrict processing of, or port any personal data submitted through direct contact inquiries. Reach out via our Contact page to exercise these rights.'}
              </p>
            </section>

            <section className="space-y-2 pt-2">
              <h2 className="font-bold text-cyan-400 text-base">
                {lang === 'ar' ? '4. حقوق الخصوصية في كاليفورنيا (CCPA / CPRA)' : '4. California Privacy Rights (CCPA / CPRA)'}
              </h2>
              <p>
                {lang === 'ar'
                  ? 'نؤكد بوضوح أن ديسك سبيس 4K لا يبيع ولا يؤجر أي بيانات شخصية للمستخدمين لأي جهة تجارية. ويحق للمقيمين في ولاية كاليفورنيا طلب الاطلاع على فئات البيانات التقنية أو طلب حذف أي رسائل تواصل مرسلة عبر الموقع.'
                  : 'DeskSpace4K does NOT sell or rent user personal information to third parties. California consumers may request disclosure or deletion of any personal information voluntarily submitted via contact requests.'}
              </p>
            </section>

            <section className="space-y-2 pt-2">
              <h2 className="font-bold text-cyan-400 text-base">
                {lang === 'ar' ? '5. خصوصية الأطفال (COPPA)' : '5. Children’s Information (COPPA)'}
              </h2>
              <p>
                {lang === 'ar'
                  ? 'لا يستهدف موقع ديسك سبيس 4K جمع بيانات الأطفال دون سن 13 عاماً. إذا كنت تعتقد أن طفلاً أرسل بيانات شخصية عبر نموذج الاتصال، يرجى إخطارنا فوراً لحذفها.'
                  : 'DeskSpace4K does not knowingly collect personally identifiable information from children under 13. If you believe a child submitted personal details, contact us immediately and we will promptly purge those records.'}
              </p>
            </section>
          </article>
        );

      case 'terms':
        return (
          <article className="space-y-5 text-sm text-neutral-300 leading-relaxed">
            <div className="flex items-start gap-4 pb-6 border-b border-[#242736]">
              <div className="p-3 rounded-2xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 shrink-0">
                <FileText className="w-6 h-6" />
              </div>
              <div>
                <h1 className="text-2xl sm:text-3xl font-black text-white tracking-tight">
                  {t.termsOfService}
                </h1>
                <p className="text-xs sm:text-sm text-neutral-400 mt-1">
                  {lang === 'ar'
                    ? 'شروط استخدام المنصة، رخصة الاستخدام الشخصي للخلفيات، وقواعد السلوك'
                    : 'Platform Terms of Use, Personal Wallpaper License, and Acceptable Conduct'}
                </p>
              </div>
            </div>

            <p>
              {lang === 'ar'
                ? `باستخدامك لموقع ديسك سبيس 4K (${siteDomain}) أو تحميل أي صور أو فيديوهات منه، فإنك توافق على الالتزام بهذه الشروط والأحكام وجميع القوانين والأنظمة المعمول بها.`
                : `By accessing DeskSpace4K (${siteDomain}) or downloading wallpaper assets, you agree to comply with these Terms of Service and all applicable laws and copyright regulations.`}
            </p>

            <section className="space-y-2 pt-2">
              <h2 className="font-bold text-cyan-400 text-base">
                {lang === 'ar' ? '1. ترخيص الاستخدام الشخصي المجاني' : '1. Free Personal Use License'}
              </h2>
              <p>
                {lang === 'ar'
                  ? 'جميع خلفيات 4K والخلفيات المتحركة المتاحة في المعرض مرخصة مجاناً للاستخدام الشخصي غير التجاري كخلفيات لأجهزة الكمبيوتر المكتبية والمحمولة والهواتف الذكية والأجهزة اللوحية. يُحظر إعادة بيع الملفات، أو تجميعها في حزم مدفوعة، أو إعادة توزيعها عبر منصات منافسة دون تصريح خطي.'
                  : 'All static 4K wallpapers and 60 FPS live loops on DeskSpace4K are offered free of charge for personal, non-commercial customization on desktop monitors, laptops, tablets, and smartphones. You may not resell, sublicense, distribute in commercial stock packs, or mirror our repository.'}
              </p>
            </section>

            <section className="space-y-2 pt-2">
              <h2 className="font-bold text-cyan-400 text-base">
                {lang === 'ar' ? '2. الاستخدامات المحظورة وحماية البنية التحتية' : '2. Prohibited Conduct & Infrastructure Integrity'}
              </h2>
              <ul className="list-disc list-inside space-y-1.5 text-neutral-300">
                <li>
                  {lang === 'ar'
                    ? 'يُمنع استخدام أدوات السحب الآلي المكثف (Bulk Scrapers / Bots) لتحميل المكتبة بشكل يؤثر على سرعة استجابة الخوادم.'
                    : 'Running automated bulk scrapers, bots, or high-concurrency download scripts that degrade hosting or storage bandwidth.'}
                </li>
                <li>
                  {lang === 'ar'
                    ? 'يُمنع التلاعب بواجهة الإعلانات المعتمدة أو محاولة التحايل على آليات الأمان أو الروابط.'
                    : 'Attempting to interfere with approved advertising placements, analytics scripts, or site security rules.'}
                </li>
                <li>
                  {lang === 'ar'
                    ? 'يُمنع إرسال بلاغات حقوق نشر كاذبة أو انتحال صفة الملاك الفعليين للأعمال الفنية.'
                    : 'Submitting false ownership claims or fraudulent copyright takedown requests.'}
                </li>
              </ul>
            </section>

            <section className="space-y-2 pt-2">
              <h2 className="font-bold text-cyan-400 text-base">
                {lang === 'ar' ? '3. إخلاء المسؤولية وتحديث الشروط' : '3. Disclaimer of Warranties & Updates'}
              </h2>
              <p>
                {lang === 'ar'
                  ? 'يُقدم المحتوى والخدمات التقنية "كما هي" و"حسب التوفر" دون أي ضمانات صريحة أو ضمنية. تحتفظ إدارة ديسك سبيس 4K بحق تحديث هذه الشروط عند الحاجة لضمان الامتثال المستمر.'
                  : 'All media and browser tools are provided on an "as is" and "as available" basis without warranties of uninterrupted uptime. DeskSpace4K may revise these terms periodically to reflect legal or technical updates.'}
              </p>
            </section>
          </article>
        );

      case 'dmca':
        return (
          <article className="space-y-5 text-sm text-neutral-300 leading-relaxed">
            <div className="flex items-start gap-4 pb-6 border-b border-[#242736]">
              <div className="p-3 rounded-2xl bg-amber-500/10 border border-amber-500/30 text-amber-400 shrink-0">
                <Scale className="w-6 h-6" />
              </div>
              <div>
                <h1 className="text-2xl sm:text-3xl font-black text-white tracking-tight">
                  {lang === 'ar' ? 'حقوق الملكية الفكرية وسياسة DMCA' : 'DMCA & Copyright Compliance Policy'}
                </h1>
                <p className="text-xs sm:text-sm text-neutral-400 mt-1">
                  {lang === 'ar'
                    ? 'بروتوكول الإبلاغ عن انتهاك حقوق الطبع والنشر وإزالة المحتوى وفق المادة (17 U.S.C. § 512)'
                    : 'Digital Millennium Copyright Act Notice & Takedown Procedure (17 U.S.C. § 512)'}
                </p>
              </div>
            </div>

            <p>
              {lang === 'ar'
                ? 'يحترم موقع ديسك سبيس 4K حقوق الملكية الفكرية للمبدعين والمصورين والرسامين الرقميين حول العالم. نلتزم بالاستجابة الفورية لإشعارات حقوق الطبع والنشر الصحيحة وفق أحكام قانون الألفية للملكية الرقمية (DMCA) والأنظمة الدولية.'
                : 'DeskSpace4K respects the intellectual property rights of digital artists, illustrators, photographers, and game studios worldwide. We respond expeditiously to valid copyright takedown notices submitted in accordance with the Digital Millennium Copyright Act.'}
            </p>

            <div className="p-4 rounded-2xl bg-amber-500/10 border border-amber-500/30 text-amber-200 text-xs sm:text-sm">
              <div className="font-bold mb-1.5 flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0" />
                <span>{lang === 'ar' ? 'متطلبات إشعار الإزالة السريعة (24–48 ساعة):' : 'Formal Takedown Notice Elements (24–48h Action):'}</span>
              </div>
              <p className="text-amber-300/90 leading-relaxed">
                {lang === 'ar'
                  ? 'إذا كنت مالكاً لحقوق عمل فني وتعتقد أن إحدى الخلفيات منشورة دون ترخيص، يرجى تزويد وكيل حقوق النشر لدينا بالبيانات التالية لإزالتها أو إثبات النسب فوراً:'
                  : 'If you are a copyright holder or authorized agent and believe a wallpaper displayed on this website infringes your work, submit the following elements to our designated agent:'}
              </p>
            </div>

            <ol className="list-decimal list-inside space-y-2.5 text-neutral-300">
              <li>
                <strong className="text-white">{lang === 'ar' ? 'تحديد العمل المحمي:' : 'Identification of Copyrighted Work:'}</strong>{' '}
                {lang === 'ar'
                  ? 'وصف واضح للعمل الأصلي المحمي مع رابط لمعرضك الرسمي أو إثبات الملكية.'
                  : 'A clear description of the copyrighted artwork or link to your official portfolio/source.'}
              </li>
              <li>
                <strong className="text-white">{lang === 'ar' ? 'تحديد الرابط المطلوب إزالته:' : 'Exact URL on DeskSpace4K:'}</strong>{' '}
                {lang === 'ar'
                  ? 'رابط صفحة الخلفية الكامل أو المعرّف الخاص بها على المنصة.'
                  : 'The exact page URL or wallpaper slug/ID you request to be removed.'}
              </li>
              <li>
                <strong className="text-white">{lang === 'ar' ? 'بيانات التواصل المعتمدة:' : 'Claimant Contact Information:'}</strong>{' '}
                {lang === 'ar'
                  ? 'الاسم الكامل، جهة التمثيل (إن وجدت)، والبريد الإلكتروني أو رقم الهاتف.'
                  : 'Your full legal name, organization (if applicable), email address, and telephone number.'}
              </li>
              <li>
                <strong className="text-white">{lang === 'ar' ? 'إقرار حسن النية والدقة:' : 'Good-Faith & Accuracy Statement:'}</strong>{' '}
                {lang === 'ar'
                  ? 'تصريح بأنك تعتقد بحسن نية أن الاستخدام غير مصرح به وأن المعلومات المقدمة دقيقة تحت طائلة المسؤولية القانونية.'
                  : 'A statement of good-faith belief that the disputed usage is unauthorized and that the notice information is accurate under penalty of perjury.'}
              </li>
              <li>
                <strong className="text-white">{lang === 'ar' ? 'التوقيع:' : 'Physical or Electronic Signature:'}</strong>{' '}
                {lang === 'ar'
                  ? 'توقيع مالك الحقوق أو المفوض بالتصرف نيابة عنه.'
                  : 'An electronic or physical signature of the rights owner or authorized representative.'}
              </li>
            </ol>

            <div className="p-5 rounded-2xl bg-[#13151D] border border-[#252838] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <h2 className="font-bold text-white text-sm">
                  {lang === 'ar' ? 'وكيل حقوق النشر المعتمد (DMCA Agent)' : 'Designated Copyright Agent'}
                </h2>
                <p className="text-xs text-cyan-400 font-mono mt-1">
                  dmca@deskspace4k.com · support@deskspace4k.com
                </p>
              </div>
              <Link
                to="/contact"
                className="px-4 py-2.5 rounded-xl bg-cyan-500/15 hover:bg-cyan-500/25 border border-cyan-500/40 text-cyan-300 font-bold text-xs transition-colors inline-flex items-center justify-center gap-2 shrink-0"
              >
                <Mail className="w-3.5 h-3.5" />
                <span>{lang === 'ar' ? 'إرسال إشعار عبر صفحة التواصل' : 'Submit via Contact Form'}</span>
              </Link>
            </div>
          </article>
        );
    }
  };

  return (
    <div className="w-full max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12 animate-fade-in">
      {/* Top Breadcrumb + Quick Policy Route Switcher */}
      <div className="mb-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <Link
          to="/"
          className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-[#161822] hover:bg-[#1E2130] border border-[#272B3C] text-xs font-semibold text-neutral-300 hover:text-white transition-colors self-start"
        >
          {lang === 'ar' ? <ArrowRight className="w-4 h-4 text-cyan-400" /> : <ArrowLeft className="w-4 h-4 text-cyan-400" />}
          <span>{t.blogBackToWallpapers.replace('← ', '')}</span>
        </Link>

        <nav aria-label="Legal & Compliance Pages" className="flex flex-wrap items-center gap-1.5">
          {LEGAL_ROUTE_TABS.map((tab) => {
            const isActive = tab.type === type;
            return (
              <Link
                key={tab.type}
                to={tab.path}
                className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition-colors ${
                  isActive
                    ? tab.type === 'dmca'
                      ? 'bg-amber-500/20 text-amber-300 border border-amber-500/40'
                      : 'bg-cyan-500/20 text-cyan-300 border border-cyan-500/40'
                    : 'bg-[#141620] text-neutral-400 hover:text-white border border-[#242738]'
                }`}
              >
                {getTabLabel(tab.type)}
              </Link>
            );
          })}
        </nav>
      </div>

      {/* Main Crawlable Full-Page Card */}
      <div className="bg-[#15161D] border border-[#252838] rounded-3xl shadow-2xl p-6 sm:p-10">
        {renderPageContent()}

        <div className="mt-8 pt-5 border-t border-[#232635] flex flex-wrap items-center justify-between gap-3 text-xs text-neutral-400">
          <span className="flex items-center gap-1.5 font-mono">
            <Globe className="w-3.5 h-3.5 text-cyan-400" />
            <span>{t.legalRegistryBadge}</span>
          </span>
          <span className="font-mono text-neutral-500">{siteDomain}</span>
        </div>
      </div>
    </div>
  );
};
