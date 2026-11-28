import type { Language, NavView } from './types';

export const TRANSLATIONS: Record<
  Language,
  {
    brand: string;
    newProject: string;
    nav: Record<NavView, string>;
    chat: {
      title: string;
      placeholder: string;
      send: string;
      running: string;
      preview: string;
      code: string;
      attachFile: string;
      voiceInput: string;
      voiceUnsupported: string;
      quickPromptsTitle: string;
      quickPrompts: string[];
      editingActive: string;
      newMode: string;
      feedbackLabel: string;
      feedbackSent: string;
      copy: string;
      copied: string;
    };
    home: {
      headline: string;
      subhead: string;
      projectsCount: string;
      activeModel: string;
      vocabSize: string;
      securityEvents: string;
      openStudio: string;
      recentProjects: string;
    };
    projects: {
      title: string;
      searchPlaceholder: string;
      open: string;
      downloadZip: string;
      empty: string;
    };
    editor: {
      title: string;
      save: string;
      saved: string;
      searchCode: string;
      noProject: string;
    };
    files: {
      title: string;
      newFile: string;
      create: string;
      upload: string;
      delete: string;
      pathPlaceholder: string;
    };
    terminal: {
      title: string;
      run: string;
      placeholder: string;
      hint: string;
    };
    builds: {
      title: string;
      downloadProjectZip: string;
      downloadStandaloneHtml: string;
      downloadAndroidSource: string;
      downloadPlatformZip: string;
      envCheckTitle: string;
      apkNotice: string;
    };
    history: {
      title: string;
      rollback: string;
      empty: string;
    };
    models: {
      title: string;
      trainNow: string;
      training: string;
      runsTitle: string;
      registryTitle: string;
      ragTitle: string;
    };
    settings: {
      title: string;
      appearance: string;
      language: string;
      dark: string;
      light: string;
      auditLogs: string;
    };
    profile: {
      title: string;
      login: string;
      register: string;
      logout: string;
      email: string;
      password: string;
      name: string;
      signedInAs: string;
    };
    onboarding: {
      title: string;
      subtitle: string;
      startBuilding: string;
    };
  }
> = {
  fa: {
    brand: 'Vafa Code AI',
    newProject: 'پروژه جدید',
    nav: {
      chat: 'استودیو چت هوشمند',
      home: 'نمای کلی',
      projects: 'پروژه‌ها',
      editor: 'ویرایشگر کد',
      files: 'مدیریت فایل‌ها',
      terminal: 'ترمینال و اجرا',
      builds: 'مدیریت خروجی و APK',
      history: 'تاریخچه نسخه‌ها',
      models: 'مدیریت مدل اختصاصی',
      settings: 'تنظیمات و امنیت',
      profile: 'حساب کاربری',
      onboarding: 'معماری و راهنما',
    },
    chat: {
      title: 'استودیو کدنویسی هوشمند Vafa AI',
      placeholder: 'نرم‌افزار، وبسایت، API یا اپلیکیشن مورد نظر خود را به فارسی یا انگلیسی توصیف کنید...',
      send: 'اجرای عامل‌ها',
      running: 'در حال پردازش چندعاملی...',
      preview: 'پیش‌نمایش زنده',
      code: 'فایل‌های تولیدشده',
      attachFile: 'افزودن فایل متن/تصویر',
      voiceInput: 'ورودی صوتی',
      voiceUnsupported: 'مرورگر فعلی از تبدیل گفتار به متن پشتیبانی نمی‌کند.',
      quickPromptsTitle: 'شروع سریع با دستور آماده',
      quickPrompts: [
        'یک فروشگاه اینترنتی حرفه‌ای با پنل مدیریت، سبد خرید و پرداخت برای من بساز',
        'داشبورد مدیریت فروش و آمار کاربران با جدول فیلترپذیر بساز',
        'یک سرویس REST API با پایتون و SQLite همراه با تست خودکار بنویس',
        'اپلیکیشن موبایل اندروید مدیریت کارها با کاتلین و RTL بساز',
      ],
      editingActive: 'حالت ویرایش روی پروژه فعال',
      newMode: 'ساخت پروژه جدید',
      feedbackLabel: 'ثبت در حافظه یادگیری مدل',
      feedbackSent: 'بازخورد برای آموزش بعدی ذخیره شد',
      copy: 'کپی کد',
      copied: 'کپی شد',
    },
    home: {
      headline: 'موتور هوش مصنوعی مستقل برنامه‌نویسی Vafa AI',
      subhead: 'تولید، تحلیل امنیتی، تست خودکار و بسته‌بندی نرم‌افزار بدون وابستگی به API تجاری خارجی',
      projectsCount: 'پروژه‌های ذخیره‌شده',
      activeModel: 'مدل عصبی فعال',
      vocabSize: 'اندازه واژگان توکنایزر',
      securityEvents: 'رویدادهای ممیزی امنیتی',
      openStudio: 'ورود به استودیو چت',
      recentProjects: 'آخرین پروژه‌ها',
    },
    projects: {
      title: 'مدیریت پروژه‌ها',
      searchPlaceholder: 'جستجو در نام یا دامنه پروژه...',
      open: 'باز کردن در استودیو',
      downloadZip: 'دانلود ZIP',
      empty: 'هنوز پروژه‌ای ثبت نشده است.',
    },
    editor: {
      title: 'محیط توسعه و ویرایشگر کد',
      save: 'ذخیره تغییرات',
      saved: 'ذخیره شد',
      searchCode: 'جستجو در فایل‌ها...',
      noProject: 'ابتدا یک پروژه را از لیست انتخاب کنید یا در چت بسازید.',
    },
    files: {
      title: 'مدیریت فایل‌های پروژه',
      newFile: 'ایجاد فایل جدید',
      create: 'ایجاد فایل',
      upload: 'آپلود فایل',
      delete: 'حذف',
      pathPlaceholder: 'مثلاً src/helper.js',
    },
    terminal: {
      title: 'ترمینال ایزوله و اجرای تست',
      run: 'اجرای دستور',
      placeholder: 'مثلاً: python3 -m unittest discover tests یا ls -la',
      hint: 'دستورهای مجاز در محیط ایزوله: python3، node، ls، pwd، echo، cat',
    },
    builds: {
      title: 'مدیریت خروجی و بسته‌بندی نهایی',
      downloadProjectZip: 'دانلود فایل ZIP پروژه فعال',
      downloadStandaloneHtml: 'خروجی HTML تک‌فایل وب',
      downloadAndroidSource: 'دانلود سورس کامل اندروید (Kotlin Compose)',
      downloadPlatformZip: 'دانلود سورس کامل پلتفرم Vafa Code AI',
      envCheckTitle: 'وضعیت ابزارهای کامپایل در سرور فعلی',
      apkNotice: 'در کانتینر فعلی Android SDK و JDK نصب نیستند؛ سورس کامل Android Gradle همراه با Dockerfile.android و گردش‌کار GitHub Actions برای بیلد واقعی APK آماده دانلود است.',
    },
    history: {
      title: 'تاریخچه نسخه‌ها و بازگشت (Rollback)',
      rollback: 'بازگردانی به این نسخه',
      empty: 'نسخه‌ای برای این پروژه ثبت نشده است.',
    },
    models: {
      title: 'مدیریت مدل اختصاصی و آموزش',
      trainNow: 'آموزش مجدد مدل محلی',
      training: 'در حال آموزش شبکه عصبی...',
      runsTitle: 'تاریخچه اجراهای آموزش (SQLite)',
      registryTitle: 'ارزیابی مدل‌های متن‌باز و مجوزها',
      ragTitle: 'اسناد پایگاه دانش RAG',
    },
    settings: {
      title: 'تنظیمات و گزارش امنیت',
      appearance: 'پوسته ظاهری',
      language: 'زبان و جهت رابط کاربری',
      dark: 'تاریک سرمه‌ای',
      light: 'روشن',
      auditLogs: 'گزارش رویدادهای امنیتی سیستم',
    },
    profile: {
      title: 'حساب کاربری و احراز هویت محلی',
      login: 'ورود به حساب',
      register: 'ثبت‌نام کاربر جدید',
      logout: 'خروج از حساب',
      email: 'ایمیل',
      password: 'رمز عبور',
      name: 'نام کامل',
      signedInAs: 'واردشده با حساب',
    },
    onboarding: {
      title: 'معماری مستقل Vafa Code AI',
      subtitle: 'هوش مصنوعی اختصاصی طراحی‌شده از صفر با توکنایزر دوزبانه، شبکه Transformer محلی، سیستم ۱۰ عاملی و دیتابیس SQLite.',
      startBuilding: 'شروع ساخت نرم‌افزار',
    },
  },
  en: {
    brand: 'Vafa Code AI',
    newProject: 'New Project',
    nav: {
      chat: 'AI Vibe Studio',
      home: 'Overview',
      projects: 'Projects',
      editor: 'Code Editor',
      files: 'File Manager',
      terminal: 'Terminal Runner',
      builds: 'Build & APK Manager',
      history: 'Version History',
      models: 'Model Manager',
      settings: 'Settings & Security',
      profile: 'Profile & Auth',
      onboarding: 'Architecture & Docs',
    },
    chat: {
      title: 'Vafa AI Autonomous Coding Studio',
      placeholder: 'Describe the web app, API, dashboard, or mobile app to build in English or Persian...',
      send: 'Run Agents',
      running: 'Running multi-agent pipeline...',
      preview: 'Live Preview',
      code: 'Generated Files',
      attachFile: 'Attach text/image context',
      voiceInput: 'Voice input',
      voiceUnsupported: 'Speech recognition is not supported in this browser.',
      quickPromptsTitle: 'Quick Launch Prompts',
      quickPrompts: [
        'Build a full e-commerce storefront with cart, checkout, and admin inventory panel',
        'Build a customer CRM pipeline board with deal stages and totals',
        'Create a 3D orbit space runner game with keyboard controls and live score',
        'Build a Python machine learning classifier trainer with automated accuracy tests',
      ],
      editingActive: 'Editing active project',
      newMode: 'Creating new project',
      feedbackLabel: 'Save to training memory',
      feedbackSent: 'Saved to local training corpus',
      copy: 'Copy Code',
      copied: 'Copied',
    },
    home: {
      headline: 'Independent Vafa AI Coding Engine',
      subhead: 'Autonomous code synthesis, AST security scanning, sandboxed testing, and archive builds with zero commercial AI API dependency.',
      projectsCount: 'Persisted Projects',
      activeModel: 'Active Neural Model',
      vocabSize: 'Tokenizer Vocabulary',
      securityEvents: 'Security Audit Events',
      openStudio: 'Open AI Studio',
      recentProjects: 'Recent Projects',
    },
    projects: {
      title: 'Project Repository',
      searchPlaceholder: 'Search project name or domain...',
      open: 'Open in Studio',
      downloadZip: 'Download ZIP',
      empty: 'No projects found yet.',
    },
    editor: {
      title: 'Integrated Code Editor',
      save: 'Save File',
      saved: 'Saved',
      searchCode: 'Filter files...',
      noProject: 'Select an existing project or generate one in AI Studio first.',
    },
    files: {
      title: 'Project File Manager',
      newFile: 'Create New File',
      create: 'Create File',
      upload: 'Upload File',
      delete: 'Delete',
      pathPlaceholder: 'e.g. src/helper.js',
    },
    terminal: {
      title: 'Sandboxed Command Runner',
      run: 'Run Command',
      placeholder: 'e.g. python3 -m unittest discover tests or ls -la',
      hint: 'Allowed sandbox executables: python3, node, ls, pwd, echo, cat',
    },
    builds: {
      title: 'Build & Artifact Manager',
      downloadProjectZip: 'Download Active Project ZIP',
      downloadStandaloneHtml: 'Export Standalone Web HTML',
      downloadAndroidSource: 'Download Native Android Kotlin Source ZIP',
      downloadPlatformZip: 'Download Complete Vafa Code AI Platform ZIP',
      envCheckTitle: 'Detected Build Environment SDKs',
      apkNotice: 'Android SDK and JDK are not installed in this container; complete Kotlin Compose Gradle source, Dockerfile.android, and GitHub Actions APK CI are packaged for one-command compilation.',
    },
    history: {
      title: 'Version Snapshots & Rollback',
      rollback: 'Rollback to Snapshot',
      empty: 'No version snapshots recorded yet.',
    },
    models: {
      title: 'Custom Neural Model & Open-Weight Registry',
      trainNow: 'Retrain Local Model',
      training: 'Training Vafa-Micro Transformer...',
      runsTitle: 'Training Run Ledger (SQLite)',
      registryTitle: 'Open-Weight Model Compatibility & Licenses',
      ragTitle: 'RAG Knowledge Documents',
    },
    settings: {
      title: 'Settings & Security Audit Log',
      appearance: 'Theme',
      language: 'Language & Direction',
      dark: 'Navy Dark',
      light: 'Light',
      auditLogs: 'Security Audit Events',
    },
    profile: {
      title: 'Account & Local Scrypt Authentication',
      login: 'Sign In',
      register: 'Create Account',
      logout: 'Sign Out',
      email: 'Email',
      password: 'Password',
      name: 'Full Name',
      signedInAs: 'Signed in as',
    },
    onboarding: {
      title: 'Vafa Code AI Independent Architecture',
      subtitle: 'Designed from scratch with a bilingual BPE tokenizer, local pure-Python Transformer, 10-agent orchestrator, and SQLite persistence.',
      startBuilding: 'Start Building',
    },
  },
};
