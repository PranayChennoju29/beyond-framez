const configured = process.env.NEXT_PUBLIC_WHATSAPP_NUMBER?.replace(/[+\s()-]/g, "");
export const number = configured && /^[1-9]\d{7,14}$/.test(configured) ? configured : "917981469473";
const formatPhone = (digits: string) => digits.startsWith("91") && digits.length === 12
  ? "+91 " + digits.slice(2) : "+" + digits;
export const phoneLabel = formatPhone(number);
export const secondaryPhone = "919381774128";
export const secondaryLabel = formatPhone(secondaryPhone);
export const directChat = `https://wa.me/${number}`;
export const chatWithMessage = (text: string) => directChat + "?text=" + encodeURIComponent(text);
