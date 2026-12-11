import { Component, lazy, Suspense } from "react";
import CookieConsentBanner from "./CookieConsentBanner.jsx";
import CafeGuestPage from "./CafeGuestPage.jsx";
import BookingWidgetPage from "./BookingWidgetPage.jsx";
import { InspectionPublicPage } from "./InspectionApproveView.jsx";
import BusinessesPage from "./legal/BusinessesPage.jsx";
import PlatformAppsPage from "./legal/PlatformAppsPage.jsx";
import AndroidDownloadPage from "./legal/AndroidDownloadPage.jsx";
import CityIndexPage from "./legal/CityIndexPage.jsx";
import CityPage from "./legal/CityPage.jsx";
import ContactsPage from "./legal/ContactsPage.jsx";
import NotFoundPage from "./legal/NotFoundPage.jsx";
import OfferPage from "./legal/OfferPage.jsx";
import PrivacyPage from "./legal/PrivacyPage.jsx";
import PublicOrgPage from "./legal/PublicOrgPage.jsx";
import PublicShopPage from "./PublicShopPage.jsx";
import LubimayaPage from "./LubimayaPage.jsx";
import HomeFallback from "./HomeFallback.jsx";
import { shouldLoadApp } from "./viewRoutes.js";
import "./landing.css";
import "./design-kit.css";

function lazyAppImport() {
  return import("./App.jsx").catch((err) => {
    console.error("App chunk load failed", err);
    return {
      default: function AppLoadError() {
        return (
          <main className="landing page page--guest" style={{ padding: "2rem 1.25rem" }}>
            <h1>Не удалось загрузить приложение</h1>
            <p className="landing-hero-lead">
              Обновите страницу (Ctrl+F5). Если ошибка повторяется — подождите минуту после деплоя.
            </p>
            <button type="button" className="primary-btn" onClick={() => window.location.reload()}>
              Обновить
            </button>
          </main>
        );
      },
    };
  });
}

const App = lazy(lazyAppImport);

class AppChunkErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { failed: false, error: null };
  }

  static getDerivedStateFromError(error) {
    return { failed: true, error };
  }

  componentDidCatch(error, info) {
    console.error("App render failed", error, info?.componentStack);
  }

  render() {
    if (this.state.failed) {
      const detail = this.state.error?.message || String(this.state.error || "");
      return (
        <main className="landing page page--guest" style={{ padding: "2rem 1.25rem" }}>
          <h1>Ошибка интерфейса</h1>
          <p className="landing-hero-lead">Попробуйте обновить страницу.</p>
          {detail ? (
            <pre className="muted small" style={{ whiteSpace: "pre-wrap", maxWidth: 640 }}>
              {detail}
            </pre>
          ) : null}
          <button type="button" className="primary-btn" onClick={() => window.location.reload()}>
            Обновить
          </button>
        </main>
      );
    }
    return this.props.children;
  }
}

const LEGAL_ROUTES = {
  "/offer": OfferPage,
  "/contacts": ContactsPage,
  "/privacy": PrivacyPage,
  "/businesses": BusinessesPage,
  "/city": CityIndexPage,
  "/apps": PlatformAppsPage,
  "/android": AndroidDownloadPage,
  "/lubimaya_arinochka": LubimayaPage,
};

function normalizePath(pathname) {
  return pathname.replace(/\/+$/, "") || "/";
}

function LazyApp() {
  return (
    <AppChunkErrorBoundary>
      <Suspense fallback={<HomeFallback />}>
        <App />
      </Suspense>
    </AppChunkErrorBoundary>
  );
}

export default function PublicEntry() {
  const path = normalizePath(window.location.pathname);
  const LegalPage = LEGAL_ROUTES[path];
  const orgMatch = path.match(/^\/o\/([^/]+)$/);
  const widgetMatch = path.match(/^\/w\/([^/]+)$/);
  const tableMatch = path.match(/^\/t\/([^/]+)$/);
  const menuMatch = path.match(/^\/m\/([^/]+)$/);
  const shopMatch = path.match(/^\/s\/([^/]+)$/);
  const inspectionMatch = path.match(/^\/i\/([^/]+)$/);
  const cityMatch = path.match(/^\/city\/([^/]+)$/);
  const appView = shouldLoadApp(path);
  const embedMode = new URLSearchParams(window.location.search).get("embed") === "1";

  let content;
  if (appView) content = <LazyApp />;
  else if (LegalPage) content = <LegalPage />;
  else if (widgetMatch) content = <BookingWidgetPage slug={decodeURIComponent(widgetMatch[1])} />;
  else if (orgMatch) content = <PublicOrgPage slug={decodeURIComponent(orgMatch[1])} />;
  else if (shopMatch)
    content = <PublicShopPage slug={decodeURIComponent(shopMatch[1])} embedded={embedMode} />;
  else if (inspectionMatch) content = <InspectionPublicPage token={decodeURIComponent(inspectionMatch[1])} />;
  else if (tableMatch)
    content = <CafeGuestPage mode="table" keyId={decodeURIComponent(tableMatch[1])} embed={embedMode} />;
  else if (menuMatch)
    content = <CafeGuestPage mode="org" keyId={decodeURIComponent(menuMatch[1])} embed={embedMode} />;
  else if (cityMatch) content = <CityPage cityKey={decodeURIComponent(cityMatch[1]).toLowerCase()} />;
  else content = <NotFoundPage />;

  const hideCookie = path === "/lubimaya_arinochka";

  return (
    <>
      {content}
      {hideCookie ? null : <CookieConsentBanner />}
    </>
  );
}
