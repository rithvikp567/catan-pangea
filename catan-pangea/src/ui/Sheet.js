/**
 * Makes the settings panel a modal sheet on phones (bottom sheet in
 * portrait, side drawer in landscape) and a collapsible sidebar on desktop.
 */
export const DESKTOP_QUERY = "(min-width: 900px) and (min-height: 560px)";

export class Sheet {
  /**
   * @param {HTMLElement} panel
   * @param {HTMLElement} scrim
   * @param {object} p
   * @param {HTMLElement} p.opener   button that toggles the sheet
   * @param {HTMLElement} p.closer   close button inside the sheet
   * @param {HTMLElement} p.desktopOpener   button that toggles the desktop sidebar
   * @param {import("../app/storage.js").SafeStorage} p.storage
   */
  constructor(panel, scrim, { opener, closer, desktopOpener, storage }){
    Object.assign(this, { panel, scrim, opener, desktopOpener, storage, isOpen:false });
    this.desktop = matchMedia(DESKTOP_QUERY);
    this.desktopOpen = storage.get("desktopSettingsOpen", true) !== false;

    opener.addEventListener("click", () => this.toggle());
    closer.addEventListener("click", () => this.close());
    scrim.addEventListener("click", () => this.close());
    desktopOpener.addEventListener("click", () => this.#setDesktopOpen(!this.desktopOpen));
    document.addEventListener("keydown", e => {
      if(e.key !== "Escape" || document.querySelector("dialog[open]")) return;
      if(this.isOpen) this.close();
      else if(!this.isModal && this.desktopOpen && this.panel.contains(document.activeElement)) this.#setDesktopOpen(false);
    });
    this.desktop.addEventListener("change", () => {
      const active = document.activeElement;
      const restoreFocus = active === opener || active === desktopOpener || this.panel.contains(active);
      this.isOpen = false;
      this.#sync();
      if(restoreFocus) (this.isModal ? opener : desktopOpener).focus({ preventScroll:true });
    });
    this.#sync();
  }

  get isModal(){ return !this.desktop.matches; }

  open(){
    if(!this.isModal) return;
    this.isOpen = true;
    this.#sync();
    this.panel.querySelector("button, input, summary")?.focus({ preventScroll:true });
  }

  close(){
    if(!this.isOpen) return;
    this.isOpen = false;
    this.#sync();
    this.opener.focus({ preventScroll:true });
  }

  toggle(){ this.isOpen ? this.close() : this.open(); }

  #setDesktopOpen(open){
    if(this.isModal) return;
    this.desktopOpen = open;
    this.storage.set("desktopSettingsOpen", open);
    if(!open && this.panel.contains(document.activeElement)) this.desktopOpener.focus({ preventScroll:true });
    this.#sync();
  }

  #sync(){
    const modal = this.isModal, open = modal && this.isOpen;
    this.panel.classList.toggle("is-open", open);
    this.panel.inert = modal ? !open : !this.desktopOpen;
    document.body.toggleAttribute("data-settings-closed", !modal && !this.desktopOpen);
    if(modal){ this.panel.setAttribute("role", "dialog"); this.panel.setAttribute("aria-modal", String(open)); }
    else { this.panel.removeAttribute("role"); this.panel.removeAttribute("aria-modal"); }
    this.scrim.hidden = !open;
    requestAnimationFrame(() => this.scrim.classList.toggle("is-open", open));
    this.opener.setAttribute("aria-expanded", String(open));
    this.desktopOpener.setAttribute("aria-expanded", String(this.desktopOpen));
  }
}
