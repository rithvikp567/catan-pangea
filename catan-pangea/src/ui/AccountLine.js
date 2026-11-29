/**
 * Who's signed in on this device, in the top bar next to the brand:
 * Profile photo links to Today's Games, beside Sign out. Signing out only forgets
 * the profile on this device — the seat stays, so picking the profile again
 * (here or on another phone) is straight back in the game.
 */
import { h } from "./dom.js";
import { profileAvatar } from "./ProfilePhoto.js";

export class AccountLine {
  /**
   * @param {HTMLElement} el
   * @param {object} p
   * @param {import("../app/GameController.js").GameController} p.game
   * @param {() => void} p.onOpenRooms
   * @param {() => void} p.onSignOut
   * @param {() => void} p.onSignIn
   */
  constructor(el, { game, onOpenRooms, onSignOut, onSignIn }){
    Object.assign(this, { el, game, onOpenRooms, onSignOut, onSignIn });
    this.key = null;
    game.onChange(() => this.render());
    this.render();
  }

  render(){
    const me = this.game.me, ready = !!this.game.state;
    const key = !ready ? "" : me ? `me|${me.id}|${me.name}` : "none";
    if(key === this.key && me?.photo === this.photo) return;
    this.key = key;
    this.photo = me?.photo;
    this.el.hidden = !ready;
    if(!ready) return;
    this.el.replaceChildren(...(me
      ? [h("button", { type:"button", class:"account-btn account-profile", title:"Today's Games",
         "aria-label":`Open Today's Games as ${me.name}`, onClick:() => this.onOpenRooms() }, profileAvatar(me)),
         h("button", { type:"button", class:"account-btn", "aria-label":`Sign out ${me.name}`, onClick:() => this.onSignOut() }, "Sign out")]
      : [h("button", { type:"button", class:"account-btn", onClick:() => this.onSignIn() }, "Sign in")]));
  }
}
