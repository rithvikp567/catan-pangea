/** Profile photos travel with the roster, so keep the encoded thumbnail small. */
export const PROFILE_PHOTO_LIMIT = 24 * 1024;

const JPEG_DATA = /^data:image\/jpeg;base64,\/9j\/[A-Za-z0-9+/]*={0,2}$/;

export function isProfilePhoto(value){
  return typeof value === "string" && value.length <= PROFILE_PHOTO_LIMIT && JPEG_DATA.test(value);
}
