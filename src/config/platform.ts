export const platformConfig = {
  branding: {
    appNameAr: "منصة بناء الوكلاء الذكيين",
    companyNameAr: "شركة السياحة والعمرة",
    colors: {
      primary: "#006C35",
      gold: "#C9A227",
    },
    showNationalDayBanner: true,
    nationalDayBannerTextAr: "🎉 نحتفل باليوم الوطني السعودي",
  },
  api: {
    basePath: "/api/v1",
    baseUrl: process.env.NEXT_PUBLIC_API_URL || "http://localhost:4000",
  },
  localization: {
    defaultLanguage: "ar",
    direction: "rtl",
  },
};