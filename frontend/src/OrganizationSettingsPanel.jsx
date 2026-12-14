import { useMemo, useState } from "react";
import { LoadErrorBanner } from "./LoadErrorBanner.jsx";
import OrgMessengerChannelsForm from "./OrgMessengerChannelsForm.jsx";
import OrgBookingMessagesSection from "./OrgBookingMessagesSection.jsx";
import OrgAcquiringFields from "./OrgAcquiringFields.jsx";
import OrgMoyNalogPanel from "./OrgMoyNalogPanel.jsx";
import OrgCalendarSection from "./OrgCalendarSection.jsx";
import OrgMessagingRemindersSection from "./OrgMessagingRemindersSection.jsx";
import VoiceAdminPanel from "./VoiceAdminPanel.jsx";
import OrgClientCardSection from "./OrgClientCardSection.jsx";
import OrganizationAddressBranchesPanel from "./OrganizationAddressBranchesPanel.jsx";
import { composeOrgDisplayFromMe } from "./addressFormat.js";
import { ORG_GALLERY_MAX_PHOTOS } from "./clientOrgFeatures.js";

/** Раздел «Организация»: профиль, каналы, эквайринг, адрес и филиалы. */
export default function OrganizationSettingsPanel({
  canManageOrgSettings,
  me,
  staffEffectivePerms,
  cabinetLoadError,
  loadSellerData,
  saveProviderOrganization,
  orgAddressForm,
  setOrgAddressForm,
  profileOrgStatus,
  saveOrgMessaging,
  orgMessagingForm,
  setOrgMessagingForm,
  orgMessagingSaveStatus,
  orgTelegramLinkInfo,
  loadOrgTelegramLink,
  refreshOrgTelegramLink,
  unlinkOrgTelegram,
  orgBookingMessages,
  setOrgBookingMessages,
  saveOrgBookingMessages,
  orgSettingsHighlight,
  saveOrgAcquiring,
  orgAcquiringForm,
  setOrgAcquiringForm,
  orgAcquiringSaveStatus,
  orgCalendarLinks,
  orgCalendarStatus,
  rotateOrgCalendarToken,
  setOrgCalendarStatus,
  authFetch,
  API_URL,
  setCurrentView,
  orgProfileForm,
  setOrgProfileForm,
  saveOrgProfileInfo,
  orgProfileSaveStatus,
  orgGalleryPhotos,
  uploadOrgGalleryPhoto,
  deleteOrgGalleryPhoto,
  openOrgPhotoLightbox,
  orgMainEditOpen,
  setOrgMainEditOpen,
  syncOrgAddressFormFromMe,
  setProfileOrgStatus,
  onProfileAddressInput,
  geocodeProfileAddress,
  pickProfileSuggestion,
  detectedCity,
  addressSuggestions,
  location,
  locationForm,
  setLocationForm,
  selectedOrgBranchId,
  setSelectedOrgBranchId,
  orgBranchAddOpen,
  setOrgBranchAddOpen,
  orgBranchEditOpen,
  setOrgBranchEditOpen,
  branchGeoStatus,
  createProviderBranch,
  saveProviderBranchEdit,
  deleteProviderBranch,
  onBranchAddressInput,
  geocodeBranchAddress,
  pickBranchLocationSuggestion,
  setAddressSuggestions,
  setBranchGeoStatus,
}) {
  const sphere = me?.provider_sphere;
  const isMp = sphere === "marketplaces";
  const isCafe = sphere === "cafe_restaurant";
  const orgSections = useMemo(() => {
    if (me?.role !== "provider") return [];
    if (isMp) {
      return [
        { id: "org-name", label: "Название" },
        { id: "org-notify", label: "Уведомления" },
      ];
    }
    if (isCafe) {
      return [
        { id: "org-notify", label: "Уведомления" },
        { id: "org-tax", label: "Мой налог" },
        { id: "org-card", label: "Карточка" },
        { id: "org-address", label: "Адрес и филиалы" },
      ];
    }
    const list = [
      { id: "org-booking-msg", label: "Сообщения записи" },
      { id: "org-pay", label: "Предоплата" },
      { id: "org-calendar", label: "Календарь" },
      { id: "org-reminders", label: "Напоминания" },
    ];
    if (sphere === "hair_salon" || sphere === "service_center") {
      list.push({ id: "org-voice", label: "Голос" });
    }
    list.push(
      { id: "org-tax", label: "Мой налог" },
      { id: "org-card", label: "Карточка" },
      { id: "org-address", label: "Адрес и филиалы" },
    );
    return list;
  }, [me?.role, isMp, isCafe, sphere]);
  const [activeOrgSection, setActiveOrgSection] = useState(orgSections[0]?.id || "org-name");

  function goOrgSection(id) {
    setActiveOrgSection(id);
    const el = document.getElementById(id);
    if (el) el.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  if (!canManageOrgSettings) return null;
  return (
    <section className="card profile-card org-settings-card cabinet-sheet settings-layout">
      <h2>Организация</h2>
      {cabinetLoadError ? (
        <LoadErrorBanner message={cabinetLoadError} onRetry={() => void loadSellerData()} />
      ) : null}
      {me?.role === "staff" && staffEffectivePerms.can_delegate_permissions && (
        <p className="muted">
          {me?.provider_sphere === "marketplaces" || me?.employer_sphere === "marketplaces"
            ? "Название организации настраивает руководитель. Команду и права — в разделе «Сотрудники»."
            : "Адрес организации и филиалы настраивает руководитель. Команду, должности и права — в разделе «Сотрудники»."}
        </p>
      )}
      <div className="settings-layout-body">
        {orgSections.length ? (
          <nav className="settings-side-nav" aria-label="Категории организации">
            {orgSections.map((s) => (
              <button
                key={s.id}
                type="button"
                className={`settings-side-nav-item${activeOrgSection === s.id ? " is-active" : ""}`}
                onClick={() => goOrgSection(s.id)}
              >
                {s.label}
              </button>
            ))}
          </nav>
        ) : null}
        <div className="settings-main">
      {me?.role === "provider" && me?.provider_sphere === "marketplaces" && (
        <>
          <p className="muted">
            Ключи площадок, товары и заказы — в разделе «Маркетплейсы». Здесь — название организации и каналы
            уведомлений (Telegram и др.), куда уходят алерты о заказах и ошибках синка.
          </p>
          <form onSubmit={saveProviderOrganization} className="form" id="org-name">
            <label className="field-label" htmlFor="org-mp-name">
              Название организации
            </label>
            <input
              id="org-mp-name"
              placeholder="Название организации"
              value={orgAddressForm.organization_name}
              onChange={(e) => setOrgAddressForm({ ...orgAddressForm, organization_name: e.target.value })}
              required
            />
            <button type="submit">Сохранить</button>
            <p className="status">{profileOrgStatus}</p>
          </form>

          <div className="form" id="org-notify">
          <h3>Уведомления и мессенджеры</h3>
          <p className="muted small">
            Подключите Telegram (рекомендуется): в «Маркетплейсы → Управление» включите «Telegram» и типы алертов —
            сообщения пойдут в этот чат организации. Push приходит на устройства с приложением.
          </p>
          <form onSubmit={saveOrgMessaging} className="form">
            <OrgMessengerChannelsForm
              form={orgMessagingForm}
              onChange={setOrgMessagingForm}
              saveStatus={orgMessagingSaveStatus}
              telegramLinkInfo={orgTelegramLinkInfo}
              onLoadTelegramLink={loadOrgTelegramLink}
              onRefreshTelegramLink={refreshOrgTelegramLink}
              onUnlinkTelegram={unlinkOrgTelegram}
            />
          </form>
          </div>
        </>
      )}
      {me?.role === "provider" && me?.provider_sphere !== "marketplaces" && (
        <>
          {me?.provider_sphere !== "cafe_restaurant" ? (
            <>
              <div id="org-booking-msg">
              <OrgBookingMessagesSection
                messages={orgBookingMessages}
                onChange={setOrgBookingMessages}
                onSubmit={saveOrgBookingMessages}
                settingsHighlight={orgSettingsHighlight}
              />
              </div>

              <div className="form" id="org-pay">
              <h3>Предоплата при записи</h3>
              <p className="muted small">
                Чтобы снизить неприходы, включите частичную или полную предоплату. Деньги идут в магазин выбранного
                эквайера организации, не на счёт платформы. Неоплаченная запись снимается через 10 минут.
              </p>
              <form onSubmit={saveOrgAcquiring} className="form">
                <OrgAcquiringFields
                  form={orgAcquiringForm}
                  onChange={setOrgAcquiringForm}
                  saveStatus={orgAcquiringSaveStatus}
                  providerSphere={me?.provider_sphere}
                />
              </form>
              </div>

              <div id="org-calendar">
              <OrgCalendarSection
                links={orgCalendarLinks}
                status={orgCalendarStatus}
                onRotateToken={rotateOrgCalendarToken}
                onCopyStatus={setOrgCalendarStatus}
              />
              </div>

              <div id="org-reminders">
              <OrgMessagingRemindersSection
                form={orgMessagingForm}
                onChange={setOrgMessagingForm}
                onSubmit={saveOrgMessaging}
                saveStatus={orgMessagingSaveStatus}
                telegramLinkInfo={orgTelegramLinkInfo}
                onLoadTelegramLink={loadOrgTelegramLink}
                onRefreshTelegramLink={refreshOrgTelegramLink}
                onUnlinkTelegram={unlinkOrgTelegram}
              />
              </div>

              {(me?.provider_sphere === "hair_salon" || me?.provider_sphere === "service_center") && (
                <div id="org-voice">
                <VoiceAdminPanel
                  authFetch={authFetch}
                  API_URL={API_URL}
                  apiOrigin={String(API_URL || "").replace(/\/api\/?$/, "")}
                  onOpenSubscriptions={() => setCurrentView("subscriptions")}
                />
                </div>
              )}
            </>
          ) : (
            <>
              <div className="form" id="org-notify">
              <h3>Уведомления</h3>
              <p className="muted small">
                Подключите Telegram или другие каналы для оповещений по заказам кафе. Настройки онлайн-оплаты — во вкладке
                «Зал и меню → Режимы, доставка и оплата».
              </p>
              <form onSubmit={saveOrgMessaging} className="form">
                <OrgMessengerChannelsForm
                  form={orgMessagingForm}
                  onChange={setOrgMessagingForm}
                  saveStatus={orgMessagingSaveStatus}
                  telegramLinkInfo={orgTelegramLinkInfo}
                  onLoadTelegramLink={loadOrgTelegramLink}
                  onRefreshTelegramLink={refreshOrgTelegramLink}
                  onUnlinkTelegram={unlinkOrgTelegram}
                />
              </form>
              </div>
            </>
          )}

          <div id="org-tax">
          <OrgMoyNalogPanel authFetch={authFetch} API_URL={API_URL} />
          </div>

          <div id="org-card">
          <OrgClientCardSection
            form={orgProfileForm}
            onChange={setOrgProfileForm}
            onSubmit={saveOrgProfileInfo}
            saveStatus={orgProfileSaveStatus}
            galleryPhotos={orgGalleryPhotos}
            onUploadGalleryPhotos={async (files) => {
              const slotsLeft = ORG_GALLERY_MAX_PHOTOS - orgGalleryPhotos.length;
              for (const f of files.slice(0, slotsLeft)) {
                const ok = await uploadOrgGalleryPhoto(f);
                if (!ok) break;
              }
            }}
            onDeleteGalleryPhoto={deleteOrgGalleryPhoto}
            onOpenGalleryLightbox={openOrgPhotoLightbox}
            organizationSlug={me?.organization_slug}
            showBookingWidget={me?.role === "provider" && me?.provider_sphere !== "cafe_restaurant"}
          />
          </div>

          <div id="org-address">
          <OrganizationAddressBranchesPanel
            orgName={orgAddressForm.organization_name}
            orgDisplayAddress={composeOrgDisplayFromMe(me)}
            orgAddressForm={orgAddressForm}
            onOrgAddressFormChange={setOrgAddressForm}
            orgMainEditOpen={orgMainEditOpen}
            onOrgMainEditOpenChange={setOrgMainEditOpen}
            profileOrgStatus={profileOrgStatus}
            onSaveOrganization={saveProviderOrganization}
            onSyncOrgFromMe={syncOrgAddressFormFromMe}
            onCancelOrgMainEdit={() => {
              syncOrgAddressFormFromMe();
              setOrgMainEditOpen(false);
              setProfileOrgStatus("");
            }}
            onProfileAddressInput={onProfileAddressInput}
            onGeocodeProfileAddress={geocodeProfileAddress}
            onPickProfileSuggestion={pickProfileSuggestion}
            detectedCity={detectedCity}
            addressSuggestions={addressSuggestions}
            branches={location}
            locationForm={locationForm}
            onLocationFormChange={setLocationForm}
            selectedBranchId={selectedOrgBranchId}
            onSelectedBranchIdChange={setSelectedOrgBranchId}
            branchAddOpen={orgBranchAddOpen}
            onBranchAddOpenChange={setOrgBranchAddOpen}
            branchEditOpen={orgBranchEditOpen}
            onBranchEditOpenChange={setOrgBranchEditOpen}
            branchGeoStatus={branchGeoStatus}
            onCreateBranch={createProviderBranch}
            onSaveBranchEdit={saveProviderBranchEdit}
            onDeleteBranch={deleteProviderBranch}
            onBranchAddressInput={onBranchAddressInput}
            onGeocodeBranchAddress={geocodeBranchAddress}
            onPickBranchSuggestion={pickBranchLocationSuggestion}
            onClearAddressSuggestions={() => setAddressSuggestions([])}
            onClearBranchGeoStatus={() => setBranchGeoStatus("")}
          />
          </div>
        </>
      )}
        </div>
      </div>
    </section>
  );
}
