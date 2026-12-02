import { isProfilePhoto } from "../game/profilePhoto.js";
import { h } from "./dom.js";

const PHOTO_SIZE = 128;
const SOURCE_LIMIT = 20 * 1024 * 1024;

export function profilePhotoImage(photo){
  return isProfilePhoto(photo) ? h("img", {
    alt:"", src:photo, decoding:"async", onError:e => e.currentTarget.remove(),
  }) : null;
}

export function profileAvatar(profile){
  const initials = profile.name.trim().split(/\s+/).slice(0, 2).map(word => [...word][0]?.toUpperCase()).join("");
  return h("span", { class:"avatar profile-avatar", "aria-hidden":"true" }, initials, profilePhotoImage(profile.photo));
}

async function thumbnail(file){
  if(file.size > SOURCE_LIMIT) throw new Error("Choose a photo up to 20 MB.");
  const url = URL.createObjectURL(file);
  try{
    const image = new Image();
    image.src = url;
    await image.decode();
    const square = Math.min(image.naturalWidth, image.naturalHeight);
    if(!square) throw new Error();
    const canvas = h("canvas", { width:PHOTO_SIZE, height:PHOTO_SIZE });
    const context = canvas.getContext("2d", { alpha:false });
    context.fillStyle = "#fff";                       /* transparent input on a neutral background */
    context.fillRect(0, 0, PHOTO_SIZE, PHOTO_SIZE);
    context.drawImage(image, (image.naturalWidth - square) / 2, (image.naturalHeight - square) / 2,
      square, square, 0, 0, PHOTO_SIZE, PHOTO_SIZE);
    const photo = canvas.toDataURL("image/jpeg", .82);
    if(!isProfilePhoto(photo)) throw new Error();
    return photo;
  }catch{
    throw new Error("Choose a photo this browser can open, such as a JPEG or PNG.");
  }finally{ URL.revokeObjectURL(url); }
}

export class ProfilePhotoEditor {
  constructor(game){
    this.game = game;
    this.pending = new Set();
    this.preview = h("div", { class:"photo-preview" });
    this.input = h("input", { type:"file", accept:"image/*", hidden:true, onChange:e => {
      const file = e.target.files[0];
      e.target.value = "";
      if(file) this.#save(file);
    } });
    this.pick = h("button", { class:"btn", type:"button", onClick:() => this.input.click() }, "Add photo");
    this.remove = h("button", { class:"link-btn", type:"button", onClick:() => this.#save(null) }, "Remove photo");
    this.status = h("p", { class:"field-hint", role:"status", hidden:true }, "Saving photo…");
    this.el = h("section", { class:"look-group", "aria-labelledby":"profilePhotoTitle", hidden:true },
      h("h3", { class:"section-title", id:"profilePhotoTitle" }, "Profile photo"),
      h("div", { class:"photo-editor" }, this.preview,
        h("div", { class:"photo-actions" }, this.pick, this.remove), this.input),
      this.status);
    game.onChange(() => this.#render());
    this.#render();
  }

  #render(){
    const profile = this.game.me;
    this.el.hidden = !profile;
    if(!profile) return;
    const busy = this.pending.has(profile.id), hasPhoto = isProfilePhoto(profile.photo);
    if(this.shown?.id !== profile.id || this.shown.name !== profile.name || this.shown.photo !== profile.photo){
      this.shown = profile;
      this.preview.replaceChildren(profileAvatar(profile));
    }
    this.pick.disabled = this.remove.disabled = busy;
    this.pick.textContent = hasPhoto ? "Change photo" : "Add photo";
    this.remove.hidden = !hasPhoto;
    this.status.hidden = !busy;
  }

  async #save(file){
    const id = this.game.me?.id;
    if(!id || this.pending.has(id)) return;
    this.pending.add(id);
    this.#render();
    try{
      const photo = file ? await thumbnail(file) : null;
      await this.game.saveProfilePhoto(id, photo);
    }catch(error){ this.game.toast.show(error.message); }
    finally{
      this.pending.delete(id);
      this.#render();
      if(!file && this.game.me?.id === id && document.activeElement === document.body) this.pick.focus({ preventScroll:true });
    }
  }
}
