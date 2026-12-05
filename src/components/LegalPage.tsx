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
  Clock,
  Globe,
} from 'lucide-react';
import { Language, LegalModalType } from '../types';
import { translations } from '../translations';
import { getSiteDomain, SEOManager } from '../utils/seo';

export type StandaloneLegalPageType = Exclude<LegalModalType, null>;

interface LegalPageProps {
  type: StandaloneLegalPageType;
  lang: Language;
}

const LEGAL_NAV_ITEMS: Array<{
  type: StandaloneLegalPageType;
  path: string;
  labelKey: 'privacyPolicy' | 'termsOfService' | 'aboutUs' | 'contactUs' | 'dmcaPolicy';
}> = [
  { type: 'privacy', path: '/privacy-policy', labelKey: 'privacyPolicy' },
  { type: 'terms', path: '/terms', labelKey: 'termsOfService' },
  { type: 'about', path: '/about', labelKey: 'aboutUs' },
  { type: 'contact', path: '/contact', labelKey: 'contactUs' },
  { type: 'dmca', path: '/dmca', labelKey: 'dmcaPolicy' },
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

  const activeNavItem = LEGAL_NAV_ITEMS.find((item) => item.type === type) || LEGAL_NAV_ITEMS[0];

  const renderPageBody = () => {
    switch (type) {
      case 'about':
        return (
          <article className="space-y-6 text-sm text-neutral-300 leading-relaxed">
            <header className="flex items-start gap-4 pb-6 border-b border-[#242736]">
              <div className="p-3 rounded-2xl bg-cyan-500/10 border border-cyan-500/30 text-cyan-400 shrink-0">
                <Sparkles className="w-6 h-6" />
              </div>
              <div>
                <h1 className="text-2xl sm:text-3xl font-black text-white tracking-tight">
                  {lang === 'ar' ? 'من نحن — ديسك سبيس 4K' : 'About DeskSpace4K'}
                </h1>
                <p className="text-xs sm:text-sm text-neutral-400 mt-1">
                  {lang === 'ar'
                    ? 'المنصة الرائدة في تنظيم وتنسيق خلفيات الشاشة فائقة الدقة 4K وخلفيات الحركة الحية'
                    : 'The curated destination for native 3840×2160 Ultra HD wallpapers, live motion loops, and display science'}
                </p>
              </div>
            </header>

            <p className="text-neutral-300">
              {lang === 'ar'
                ? 'تأسست منصة ديسك سبيس 4K (DeskSpace4K) لتلبية احتياجات المصممين، المبرمجين، عشاق الألعاب، ومستخدمي الشاشات الحديثة فائقة الدقة بدقة 4K و Ultra HD و OLED الذين يبحثون عن محتوى بصري عالي الجودة بنقاء استثنائي دون ضغط جائر أو علامات مائية.'
                : 'DeskSpace4K was founded to serve software engineers, digital artists, competitive gamers, and workstation enthusiasts operating on native 4K UHD, OLED, and multi-monitor displays who demand uncompressed 3840×2160 clarity without watermark clutter or misleading download funnels.'}
            </p>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="p-5 rounded-2xl bg-[#111218] border border-[#252838] space-y-2">
                <h2 className="font-bold text-white text-sm flex items-center gap-2 text-cyan-400">
                  <CheckCircle2 className="w-4 h-4 shrink-0" />
                  <span>{lang === 'ar' ? 'دقة 3840×2160 أصلية' : 'Verified 3840×2160 4K Fidelity'}</span>
                </h2>
                <p className="text-neutral-400 text-xs sm:text-sm leading-relaxed">
                  {lang === 'ar'
                    ? 'تخضع جميع ملفات المعرض لفحص دقيق لضمان الأبعاد الأصلية بنسبة 16:9 و 21:9 و 9:16 وتوازن الألوان على شاشات العرض الحديثة.'
                    : 'Every gallery asset is reviewed for native subpixel sharpness across 16:9 desktop panels, 21:9 ultrawides, and 9:16 mobile AMOLED displays.'}
                </p>
              </div>

              <div className="p-5 rounded-2xl bg-[#111218] border border-[#252838] space-y-2">
                <h2 className="font-bold text-white text-sm flex items-center gap-2 text-purple-400">
                  <Sparkles className="w-4 h-4 shrink-0" />
                  <span>{lang === 'ar' ? 'معالجة فورية بالمتصفح' : 'Client-Side Canvas & Live Engine'}</span>
                </h2>
                <p className="text-neutral-400 text-xs sm:text-sm leading-relaxed">
                  {lang === 'ar'
                    ? 'محرك اقتطاع متقدم يعمل مباشرة في متصفحك لإنتاج أبعاد 2K و Full HD وهواتف ذكية 9:16 بسلاسة دون إعادة توجيه خارجية.'
                    : 'An in-browser HTML5 processing engine exports custom 4K, 2K, Ultrawide, and 9:16 Mobile Live variants cleanly without external ad-gateways.'}
                </p>
              </div>
            </div>

            <div className="p-5 rounded-2xl bg-[#111218] border border-[#242736] space-y-3">
              <h2 className="font-bold text-white text-sm uppercase tracking-wider">
                {lang === 'ar' ? 'التزاماتنا التحريرية وجودة المحتوى' : 'Editorial & Compliance Commitments'}
              </h2>
              <ul className="list-disc list-inside space-y-2 text-neutral-300 text-xs sm:text-sm">
                <li>
                  {lang === 'ar'
                    ? 'واجهة مستخدم نظيفة وسريعة خالية من أزرار التحميل الخادعة أو النوافذ المنبثقة المزعجة.'
                    : 'Clean, accessible navigation with direct download flows and zero deceptive ad overlays.'}
                </li>
                <li>
                  {lang === 'ar'
                    ? 'محتوى تحريري تقني أصلي في مدونة ديسك سبيس حول معايرة الشاشات وصحة العين وأداء بطاقات الرسوميات.'
                    : 'Original technical essays in DeskSpace Journal covering OLED HDR calibration, ergonomics, and GPU performance benchmarks.'}
                </li>
                <li>
                  {lang === 'ar'
                    ? 'دعم كامل للغتين العربية والإنجليزية مع احترام تام لحقوق الملكية الفكرية وتوفير آلية إبلاغ سريعة وفق قانون DMCA.'
                    : 'Full bilingual Arabic & English experience paired with transparent intellectual property and DMCA takedown governance.'}
                </li>
              </ul>
            </div>

            <div className="pt-2 flex flex-wrap items-center gap-3">
              <Link
                to="/journal"
                className="px-4 py-2.5 rounded-xl bg-cyan-500/15 hover:bg-cyan-500/25 border border-cyan-500/30 text-cyan-300 text-xs font-bold transition-colors"
              >
                {lang === 'ar' ? 'تصفح مقالات المدونة' : 'Explore DeskSpace Journal'}
              </Link>
              <Link
                to="/contact"
                className="px-4 py-2.5 rounded-xl bg-[#1B1D28] hover:bg-[#232636] border border-[#2C3044] text-neutral-200 text-xs font-bold transition-colors"
              >
                {t.contactUs}
              </Link>
            </div>
          </article>
        );

      case 'contact':
        return (
          <article className="space-y-6 text-sm text-neutral-300">
            <header className="flex items-start gap-4 pb-6 border-b border-[#242736]">
              <div className="p-3 rounded-2xl bg-purple-500/10 border border-purple-500/30 text-purple-400 shrink-0">
                <Mail className="w-6 h-6" />
              </div>
              <div>
                <h1 className="text-2xl sm:text-3xl font-black text-white tracking-tight">
                  {t.contactUs}
                </h1>
                <p className="text-xs sm:text-sm text-neutral-400 mt-1">
                  {lang === 'ar'
                    ? 'يسعدنا دائماً تلقي اقتراحاتكم، استفساراتكم، وبلاغات حقوق الملكية الفكرية'
                    : 'Direct communication channel with the DeskSpace4K editorial, technical support, and legal compliance teams'}
                </p>
              </div>
            </header>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              {/* Contact Form */}
              <div className="lg:col-span-8">
                {contactSubmitted ? (
                  <div className="p-8 text-center rounded-2xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 space-y-4">
                    <CheckCircle2 className="w-12 h-12 mx-auto text-emerald-400" />
                    <h2 className="font-bold text-lg text-white">
                      {t.contactFormSuccess}
                    </h2>
                    <p className="text-xs sm:text-sm text-neutral-300 max-w-md mx-auto leading-relaxed">
                      {t.contactFormSuccessDesc}
                    </p>
                    <div className="pt-2">
                      <button
                        type="button"
                        onClick={resetContactForm}
                        className="px-5 py-2.5 rounded-xl bg-emerald-500/20 hover:bg-emerald-500/30 text-emerald-300 text-xs font-bold transition-colors cursor-pointer"
                      >
                        {lang === 'ar' ? 'إرسال رسالة أخرى' : 'Send Another Message'}
                      </button>
                    </div>
                  </div>
                ) : (
                  <form onSubmit={handleContactSubmit} className="space-y-4 p-5 sm:p-6 rounded-2xl bg-[#111218] border border-[#242736]">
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
                          onChange={(e) =>
                            setContactFormData({ ...contactFormData, name: e.target.value })
                          }
                          placeholder={lang === 'ar' ? 'الاسم الكامل' : 'e.g. Alex Henderson'}
                          className="w-full px-3.5 py-2.5 rounded-xl bg-[#161822] border border-[#292D3F] text-white text-xs sm:text-sm placeholder:text-neutral-500 focus:outline-none focus:border-cyan-500 transition-colors"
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
                          onChange={(e) =>
                            setContactFormData({ ...contactFormData, email: e.target.value })
                          }
                          placeholder="name@example.com"
                          className="w-full px-3.5 py-2.5 rounded-xl bg-[#161822] border border-[#292D3F] text-white text-xs sm:text-sm placeholder:text-neutral-500 focus:outline-none focus:border-cyan-500 transition-colors"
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
                        onChange={(e) =>
                          setContactFormData({ ...contactFormData, subject: e.target.value })
                        }
                        className="w-full px-3.5 py-2.5 rounded-xl bg-[#161822] border border-[#292D3F] text-white text-xs sm:text-sm focus:outline-none focus:border-cyan-500 transition-colors"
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
                        onChange={(e) =>
                          setContactFormData({ ...contactFormData, message: e.target.value })
                        }
                        placeholder={
                          lang === 'ar'
                            ? 'يرجى كتابة تفاصيل استفسارك أو رقم الخلفية المحددة...'
                            : 'Provide complete details regarding your inquiry, wallpaper ID, or request...'
                        }
                        className="w-full px-3.5 py-2.5 rounded-xl bg-[#161822] border border-[#292D3F] text-white text-xs sm:text-sm placeholder:text-neutral-500 focus:outline-none focus:border-cyan-500 transition-colors resize-y"
                      />
                    </div>

                    <button
                      type="submit"
                      className="w-full py-3 px-5 rounded-xl font-bold text-xs sm:text-sm bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-400 text-black shadow-lg shadow-cyan-500/20 flex items-center justify-center gap-2 cursor-pointer transition-all active:scale-[0.99]"
                    >
                      <Send className="w-4 h-4" />
                      <span>{t.contactFormSend}</span>
                    </button>
                  </form>
                )}
              </div>

              {/* Direct Contact Info Cards */}
              <aside className="lg:col-span-4 space-y-4">
                <div className="p-5 rounded-2xl bg-[#111218] border border-[#242736] space-y-3">
                  <h2 className="text-xs font-bold uppercase tracking-wider text-cyan-400 flex items-center gap-2">
                    <Mail className="w-4 h-4" />
                    <span>{lang === 'ar' ? 'قنوات البريد الرسمية' : 'Official Email Channels'}</span>
                  </h2>
                  <div className="space-y-3 text-xs">
                    <div>
                      <div className="text-neutral-400 mb-0.5">
                        {t.contactDirectEmail}
                      </div>
                      <a
                        href="mailto:support@deskspace4k.com"
                        className="text-cyan-400 hover:text-cyan-300 font-mono underline break-all"
                      >
                        support@deskspace4k.com
                      </a>
                    </div>
                    <div className="pt-2 border-t border-[#1E2130]">
                      <div className="text-neutral-400 mb-0.5">
                        {lang === 'ar' ? 'بريد حقوق الملكية (DMCA):' : 'DMCA & Legal Notices:'}
                      </div>
                      <a
                        href="mailto:dmca@deskspace4k.com"
                        className="text-amber-400 hover:text-amber-300 font-mono underline break-all"
                      >
                        dmca@deskspace4k.com
                      </a>
                    </div>
                  </div>
                </div>

                <div className="p-5 rounded-2xl bg-[#111218] border border-[#242736] space-y-2 text-xs text-neutral-400">
                  <div className="font-bold text-white flex items-center gap-2">
                    <Clock className="w-4 h-4 text-emerald-400" />
                    <span>{lang === 'ar' ? 'متوسط وقت الاستجابة' : 'Response SLA'}</span>
                  </div>
                  <p className="leading-relaxed">
                    {lang === 'ar'
                      ? 'يتم مراجعة جميع الرسائل وبلاغات الحقوق خلال 24 إلى 48 ساعة عمل.'
                      : 'All editorial inquiries and copyright notifications are reviewed within 24–48 business hours.'}
                  </p>
                </div>
              </aside>
            </div>
          </article>
        );

      case 'privacy':
        return (
          <article className="space-y-5 text-sm text-neutral-300 leading-relaxed">
            <header className="flex items-start gap-4 pb-6 border-b border-[#242736]">
              <div className="p-3 rounded-2xl bg-cyan-500/10 border border-cyan-500/30 text-cyan-400 shrink-0">
                <ShieldCheck className="w-6 h-6" />
              </div>
              <div>
                <h1 className="text-2xl sm:text-3xl font-black text-white tracking-tight">
                  {t.privacyPolicy}
                </h1>
                <p className="text-xs sm:text-sm text-neutral-400 mt-1">
                  {lang === 'ar'
                    ? 'متوافقة بالكامل مع سياسات Google AdSense و GDPR و CCPA/CPRA لعام 2026'
                    : 'Compliant with Google AdSense Publisher Policies, GDPR, CCPA/CPRA, and International Data Standards'}
                </p>
              </div>
            </header>

            <div className="p-3.5 rounded-xl bg-[#111218] border border-[#242736] text-xs text-neutral-400 flex flex-wrap items-center justify-between gap-2">
              <div>
                <span className="font-semibold text-white">
                  {lang === 'ar' ? 'تاريخ التحديث الأخير:' : 'Last Updated:'}
                </span>{' '}
                {lang === 'ar' ? '17 أكتوبر 2026' : 'October 17, 2026'}
              </div>
              <div className="flex items-center gap-1.5 font-mono text-cyan-400">
                <Globe className="w-3.5 h-3.5" />
                <span>{siteDomain}</span>
              </div>
            </div>

            <p>
              {lang === 'ar'
                ? `في ديسك سبيس 4K (DeskSpace4K) عبر النطاق ${siteDomain}، يُعتبر الحفاظ على خصوصية الزوار أولوية قصوى. توضح هذه الوثيقة نوعية البيانات التقنية التي نقوم بجمعها وكيفية استخدامها وحمايتها بما يتطابق بالكامل مع متطلبات الناشرين في Google AdSense واللوائح الدولية لحماية البيانات.`
                : `At DeskSpace4K, accessible from ${siteDomain}, visitor privacy is of paramount importance. This Privacy Policy document outlines the types of technical and usage information collected, recorded, and utilized by DeskSpace4K in full compliance with Google AdSense publisher requirements, the EU General Data Protection Regulation (GDPR), and the California Consumer Privacy Act (CCPA).`}
            </p>

            <section className="space-y-2 pt-2">
              <h2 className="font-bold text-base text-cyan-400">
                {lang === 'ar' ? '1. ملفات السجل (Log Files)' : '1. Standard Log Files & Diagnostics'}
              </h2>
              <p>
                {lang === 'ar'
                  ? 'يتبع موقع ديسك سبيس 4K الإجراءات القياسية في استخدام ملفات السجل. تسجل هذه الملفات معلومات تقنية عامة عند زيارة الموقع مثل عنوان بروتوكول الإنترنت (IP)، نوع المتصفح، مزود خدمة الإنترنت، التاريخ والوقت، وصفحات الإحالة والخروج لتحليل الأداء وضمان أمن البنية التحتية دون ربطها بهوية شخصية.'
                  : 'DeskSpace4K follows standard industry procedures using web server log files. Logged diagnostic metadata includes internet protocol (IP) addresses, browser type, Internet Service Provider (ISP), timestamps, and referring/exit pages solely to analyze aggregate performance trends, prevent abuse, and maintain infrastructure stability.'}
              </p>
            </section>

            <section className="space-y-3 pt-2">
              <h2 className="font-bold text-base text-cyan-400">
                {lang === 'ar'
                  ? '2. ملفات تعريف الارتباط وإعلانات Google AdSense'
                  : '2. Cookies, LocalStorage & Google AdSense Partner Policies'}
              </h2>
              <p>
                {lang === 'ar'
                  ? `يستخدم الموقع ملفات تعريف الارتباط (Cookies) والتخزين المحلي في المتصفح (LocalStorage) لحفظ تفضيلات المستخدمين مثل اللغة المختارة وقائمة المفضلة. بالإضافة إلى ذلك، تعتمد منصتنا على شركة Google كطرف ثالث لعرض الإعلانات؛ حيث تستخدم Google ملفات تعريف ارتباط DART لخدمة الإعلانات لزوار ${siteDomain} بناءً على زياراتهم لموقعنا ومواقع أخرى على الإنترنت.`
                  : `DeskSpace4K uses cookies and browser LocalStorage to preserve visitor preferences such as interface language and local favorites. In addition, Google acts as a third-party advertising vendor on our site. Google uses cookies—including DoubleClick DART cookies—to serve ads to visitors based upon their visit to ${siteDomain} and other sites across the Internet.`}
              </p>
              <div className="bg-[#111218] p-4 rounded-xl border border-[#242736] text-xs sm:text-sm">
                <span className="font-semibold text-white">
                  {lang === 'ar' ? 'خيارات إلغاء الاشتراك في الإعلانات المخصصة:' : 'Opting Out of Personalized Advertising:'}
                </span>{' '}
                {lang === 'ar'
                  ? 'يمكنك إدارة أو إيقاف الإعلانات المخصصة من Google في أي وقت عبر زيارة إعدادات إعلانات Google: '
                  : 'Visitors may opt out of personalized DART advertising at any time by visiting Google Ad Settings at '}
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
                  ? ' أو عبر بوابة مبادرة الإعلان على الشبكة www.aboutads.info.'
                  : ' or via the Network Advertising Initiative at www.aboutads.info.'}
              </div>
            </section>

            <section className="space-y-2 pt-2">
              <h2 className="font-bold text-base text-cyan-400">
                {lang === 'ar' ? '3. حقوق حماية البيانات بموجب GDPR' : '3. GDPR Data Protection Rights (European Union)'}
              </h2>
              <p>
                {lang === 'ar'
                  ? 'يحق لكل مستخدم في المنطقة الاقتصادية الأوروبية التمتع بالحق في الوصول إلى البيانات، الحق في التصحيح، الحق في الحذف (الحق في النسيان)، الحق في تقييد المعالجة، والحق في نقل البيانات. يمكنك التواصل معنا في أي وقت لممارسة هذه الحقوق مجاناً.'
                  : 'Under the General Data Protection Regulation, EEA residents hold the Right to Access, Right to Rectification, Right to Erasure, Right to Restrict Processing, and Right to Data Portability. Please contact support@deskspace4k.com to submit any privacy request.'}
              </p>
            </section>

            <section className="space-y-2 pt-2">
              <h2 className="font-bold text-base text-cyan-400">
                {lang === 'ar' ? '4. حقوق المستهلك في كاليفورنيا (CCPA / CPRA)' : '4. California Consumer Privacy Act (CCPA / CPRA)'}
              </h2>
              <p>
                {lang === 'ar'
                  ? 'بموجب قانون CCPA، نؤكد أن منصة ديسك سبيس 4K لا تبيع ولا تؤجر بيانات المستخدمين الشخصية لأي طرف ثالث مطلقاً. ويحق للمستخدمين طلب الكشف عن البيانات أو حذفها في أي وقت.'
                  : 'Under the CCPA/CPRA, DeskSpace4K explicitly declares that we DO NOT SELL OR RENT PERSONAL INFORMATION to third parties. California residents may request disclosure or deletion of any stored inquiry data via our Contact Us page.'}
              </p>
            </section>

            <section className="space-y-2 pt-2">
              <h2 className="font-bold text-base text-cyan-400">
                {lang === 'ar' ? '5. حماية خصوصية الأطفال (COPPA)' : '5. Children’s Privacy Protection (COPPA)'}
              </h2>
              <p>
                {lang === 'ar'
                  ? 'نحن لا نجمع عن قصد أي معلومات تعريف شخصية من الأطفال دون سن 13 عاماً. في حال تبين إرسال أي بيانات مماثلة، يرجى مراسلتنا فوراً لحذفها بشكل عاجل.'
                  : 'DeskSpace4K does not knowingly collect personally identifiable information from children under 13 years of age. Contact us immediately if you believe a child submitted personal details so we can remove them promptly.'}
              </p>
            </section>
          </article>
        );

      case 'terms':
        return (
          <article className="space-y-5 text-sm text-neutral-300 leading-relaxed">
            <header className="flex items-start gap-4 pb-6 border-b border-[#242736]">
              <div className="p-3 rounded-2xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 shrink-0">
                <FileText className="w-6 h-6" />
              </div>
              <div>
                <h1 className="text-2xl sm:text-3xl font-black text-white tracking-tight">
                  {t.termsOfService}
                </h1>
                <p className="text-xs sm:text-sm text-neutral-400 mt-1">
                  {lang === 'ar'
                    ? 'شروط الاستخدام، ترخيص الخلفيات الشخصية، وضوابط الاستخدام العادل'
                    : 'Usage Agreement, Personal Wallpaper Licensing & Platform Conduct Guidelines'}
                </p>
              </div>
            </header>

            <p>
              {lang === 'ar'
                ? 'أهلاً بك في ديسك سبيس 4K. باستخدامك لهذا الموقع أو تحميل أي خلفية شاشة منه، فإنك توافق على الالتزام بهذه الشروط والأحكام وجميع الأنظمة المعمول بها.'
                : 'Welcome to DeskSpace4K. By accessing this website or downloading any digital 4K wallpaper media, you agree to comply with these Terms of Service and all applicable local and international regulations.'}
            </p>

            <section className="space-y-2 pt-2">
              <h2 className="font-bold text-base text-cyan-400">
                {lang === 'ar' ? '1. ترخيص الاستخدام الشخصي' : '1. Personal Use License'}
              </h2>
              <p>
                {lang === 'ar'
                  ? 'تُقدَّم جميع خلفيات الشاشة بدقة 4K و 2K وتنسيقات الهواتف المحمولة مجاناً للاستخدام الشخصي غير التجاري كخلفيات لأجهزة الكمبيوتر المكتبية، الحواسيب المحمولة، الأجهزة اللوحية، والهواتف الذكية. لا يُسمح بإعادة بيع الملفات أو توزيعها في حزم مدفوعة أو استغلالها تجارياً دون ترخيص مسبق من صاحب الحقوق.'
                  : 'All 4K wallpapers, Ultra HD stills, and 9:16 mobile live loops on DeskSpace4K are provided free for personal, non-commercial display customization on desktops, laptops, tablets, and smartphones. Re-selling, commercial repackaging, or automated redistribution of our curated catalog is strictly prohibited without prior authorization.'}
              </p>
            </section>

            <section className="space-y-2 pt-2">
              <h2 className="font-bold text-base text-cyan-400">
                {lang === 'ar' ? '2. السلوك المحظور وحماية الخوادم' : '2. Prohibited Conduct & Infrastructure Protection'}
              </h2>
              <ul className="list-disc list-inside space-y-1.5 text-neutral-300">
                <li>
                  {lang === 'ar'
                    ? 'يُحظر استخدام برامج الزحف أو السحب الآلي المكثف لتنزيل الخلفيات بشكل يضر باستقرار الخدمة.'
                    : 'Automated scraping, bulk harvesting, or high-concurrency bot downloading that degrades service bandwidth.'}
                </li>
                <li>
                  {lang === 'ar'
                    ? 'يُحظر محاولة تجاوز تدابير الأمان أو تعطيل الوحدات الإعلانية الملتزمة بالسياسات.'
                    : 'Attempting to interfere with platform security controls or compliant advertising placements.'}
                </li>
                <li>
                  {lang === 'ar'
                    ? 'يُحظر تقديم بلاغات حقوق ملكية فكرية كيدية أو غير دقيقة.'
                    : 'Submitting fraudulent or bad-faith intellectual property claims.'}
                </li>
              </ul>
            </section>

            <section className="space-y-2 pt-2">
              <h2 className="font-bold text-base text-cyan-400">
                {lang === 'ar' ? '3. إخلاء المسؤولية' : '3. Disclaimer of Warranties'}
              </h2>
              <p>
                {lang === 'ar'
                  ? 'يتم توفير محتوى الموقع وملفات الوسائط "كما هي" و"حسب توفرها" دون أي ضمانات صريحة أو ضمنية فيما يخص استمرارية الاتصال أو خلو الشبكات العالمية من الانقطاعات العارضة.'
                  : 'Materials on DeskSpace4K are provided on an "as is" and "as available" basis without warranties of any kind, whether express or implied, including fitness for a particular purpose or uninterrupted network availability.'}
              </p>
            </section>
          </article>
        );

      case 'dmca':
        return (
          <article className="space-y-5 text-sm text-neutral-300 leading-relaxed">
            <header className="flex items-start gap-4 pb-6 border-b border-[#242736]">
              <div className="p-3 rounded-2xl bg-amber-500/10 border border-amber-500/30 text-amber-400 shrink-0">
                <Scale className="w-6 h-6" />
              </div>
              <div>
                <h1 className="text-2xl sm:text-3xl font-black text-white tracking-tight">
                  {lang === 'ar' ? 'حقوق الملكية الفكرية وسياستنا (DMCA)' : 'DMCA & Copyright Compliance Policy'}
                </h1>
                <p className="text-xs sm:text-sm text-neutral-400 mt-1">
                  {lang === 'ar'
                    ? 'إجراءات الإبلاغ عن انتهاك حقوق النشر وإزالة المحتوى وفقاً لقانون الألفية الرقمية'
                    : 'Digital Millennium Copyright Act Notice & Takedown Protocol (17 U.S.C. § 512)'}
                </p>
              </div>
            </header>

            <p>
              {lang === 'ar'
                ? 'يحترم موقع ديسك سبيس 4K حقوق الملكية الفكرية للفنانين والمصورين والمصممين الرقميين حول العالم، ويلتزم التزاماً كاملاً بأحكام قانون الألفية الجديدة لحقوق طبع ونشر المواد الرقمية (DMCA) واتفاقيات حماية المصنفات الدولية.'
                : 'DeskSpace4K respects the intellectual property rights of artists, photographers, digital illustrators, and studios worldwide, strictly complying with the Digital Millennium Copyright Act (17 U.S.C. § 512) and international copyright frameworks.'}
            </p>

            <div className="p-4 rounded-2xl bg-amber-500/10 border border-amber-500/30 text-amber-200 text-xs sm:text-sm">
              <div className="font-bold mb-1.5 flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0" />
                <span>
                  {lang === 'ar' ? 'متطلبات إشعار الإزالة الفوري:' : 'Formal Takedown Notification Requirements:'}
                </span>
              </div>
              <p className="text-amber-200/90 leading-relaxed">
                {lang === 'ar'
                  ? 'إذا كنت مالكاً لعمل فني أو وكيلاً مفوضاً وتعتقد بحسن نية أن مادة منشورة على موقعنا تنتهك حقوق الطبع والنشر الخاصة بك، يرجى تزويدنا بالبيانات التالية لاتخاذ إجراء الإزالة الفوري خلال 24-48 ساعة عمل:'
                  : 'If you are a copyright owner or authorized agent and believe content on DeskSpace4K infringes your protected work, please send a formal notice containing the following details for removal within 24–48 business hours:'}
              </p>
            </div>

            <ol className="list-decimal list-inside space-y-2.5 text-neutral-300">
              <li>
                <strong className="text-white">
                  {lang === 'ar' ? 'تحديد العمل المحمي:' : 'Identification of the Copyrighted Work:'}
                </strong>{' '}
                {lang === 'ar'
                  ? 'وصف واضح للعمل الفني الأصلي المحمي بحقوق الطبع والنشر أو رابط المصدر الرسمي.'
                  : 'A clear description of the copyrighted work claimed to have been infringed, or a link to the official original work.'}
              </li>
              <li>
                <strong className="text-white">
                  {lang === 'ar' ? 'تحديد المادة المطلوب إزالتها:' : 'Identification of Material to Remove:'}
                </strong>{' '}
                {lang === 'ar'
                  ? 'الرابط المباشر (URL) أو عنوان الخلفية ومعرفها (Wallpaper ID) على ديسك سبيس 4K.'
                  : 'The exact URL, wallpaper title, or Wallpaper ID on DeskSpace4K requested for removal.'}
              </li>
              <li>
                <strong className="text-white">
                  {lang === 'ar' ? 'بيانات التواصل مع المالك:' : 'Contact Information:'}
                </strong>{' '}
                {lang === 'ar'
                  ? 'الاسم القانوني الكامل، العنوان البريدي، رقم الهاتف، والبريد الإلكتروني المعتمد.'
                  : 'Your full legal name, mailing address, telephone number, and verified email address.'}
              </li>
              <li>
                <strong className="text-white">
                  {lang === 'ar' ? 'إقرار حسن النية:' : 'Good Faith Statement:'}
                </strong>{' '}
                {lang === 'ar'
                  ? 'تصريح بأن لديك اعتقاداً بحسن نية أن استخدام المادة غير مصرح به من مالك الحقوق.'
                  : 'A statement confirming a good-faith belief that the disputed use is not authorized by the copyright owner or law.'}
              </li>
              <li>
                <strong className="text-white">
                  {lang === 'ar' ? 'التوقيع المعتمد:' : 'Electronic or Physical Signature:'}
                </strong>{' '}
                {lang === 'ar'
                  ? 'توقيع إلكتروني أو فعلي لمالك الحقوق أو الشخص المفوض بالتصرف نيابة عنه.'
                  : 'A physical or electronic signature of the person authorized to act on behalf of the owner.'}
              </li>
            </ol>

            <div className="p-5 rounded-2xl bg-[#111218] border border-[#252838] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <h2 className="font-bold text-white text-xs sm:text-sm">
                  {lang === 'ar' ? 'وكيل حقوق النشر المعتمد (DMCA Agent):' : 'Designated Copyright Agent:'}
                </h2>
                <p className="text-xs sm:text-sm text-cyan-400 font-mono mt-1">
                  <a href="mailto:dmca@deskspace4k.com" className="underline hover:text-cyan-300">
                    dmca@deskspace4k.com
                  </a>{' '}
                  ·{' '}
                  <a href="mailto:support@deskspace4k.com" className="underline hover:text-cyan-300">
                    support@deskspace4k.com
                  </a>
                </p>
              </div>

              <Link
                to="/contact"
                className="px-4 py-2.5 rounded-xl bg-cyan-500/15 hover:bg-cyan-500/25 text-cyan-300 font-bold text-xs border border-cyan-500/40 transition-colors inline-flex items-center justify-center gap-2 shrink-0"
              >
                <Mail className="w-4 h-4" />
                <span>{lang === 'ar' ? 'تقديم إشعار عبر نموذج الاتصال' : 'Submit Notice via Contact Form'}</span>
              </Link>
            </div>
          </article>
        );
    }
  };

  return (
    <div className="w-full max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8 animate-fade-in">
      {/* Top Breadcrumb Navigation */}
      <div className="flex flex-wrap items-center justify-between gap-3 mb-6 text-xs">
        <div className="flex items-center gap-2 text-neutral-400">
          <Link
            to="/"
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-[#161720] hover:bg-[#202230] border border-[#272A3C] text-neutral-200 hover:text-white transition-all font-semibold"
          >
            {lang === 'ar' ? (
              <ArrowRight className="w-3.5 h-3.5 text-cyan-400" />
            ) : (
              <ArrowLeft className="w-3.5 h-3.5 text-cyan-400" />
            )}
            <span>{lang === 'ar' ? 'العودة إلى المعرض' : 'Back to Gallery'}</span>
          </Link>
          <span className="text-neutral-600">/</span>
          <span className="text-neutral-200 font-semibold">{t[activeNavItem.labelKey]}</span>
        </div>
      </div>

      {/* Crawl-friendly Route Tabs */}
      <nav
        aria-label={t.navLegalMenu}
        className="flex flex-wrap items-center gap-2 mb-6 p-2 rounded-2xl bg-[#14151D] border border-[#242736]"
      >
        {LEGAL_NAV_ITEMS.map((item) => {
          const isActive = item.type === type;
          const isDmca = item.type === 'dmca';
          return (
            <Link
              key={item.type}
              to={item.path}
              className={`px-3.5 py-2 rounded-xl text-xs font-bold transition-all ${
                isActive
                  ? isDmca
                    ? 'bg-amber-500/20 text-amber-300 border border-amber-500/40'
                    : 'bg-cyan-500/20 text-cyan-300 border border-cyan-500/40'
                  : 'text-neutral-400 hover:text-white hover:bg-[#1C1E2A]'
              }`}
            >
              {t[item.labelKey]}
            </Link>
          );
        })}
      </nav>

      {/* Page Body */}
      <div className="rounded-3xl bg-[#15161D] border border-[#252838] p-6 sm:p-8 lg:p-10 shadow-2xl">
        {renderPageBody()}

        <footer className="mt-8 pt-4 border-t border-[#232635] flex flex-wrap items-center justify-between gap-2 text-xs text-neutral-400">
          <span className="font-mono text-[11px]">{t.legalRegistryBadge}</span>
          <Link
            to="/"
            className="text-cyan-400 hover:text-cyan-300 font-semibold transition-colors"
          >
            {lang === 'ar' ? 'تصفح خلفيات 4K ←' : 'Browse 4K Gallery →'}
          </Link>
        </footer>
      </div>
    </div>
  );
};
