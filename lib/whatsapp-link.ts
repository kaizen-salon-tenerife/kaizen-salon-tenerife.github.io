/** Use WhatsApp's HTTPS app entry point so the installed app can open normally.
 * Customer contact keeps its original Unicode template in the text parameter.
 */
export function whatsappLink(phone:string,message:string,options:{preserveEmoji?:boolean}={}) {
  const text=options.preserveEmoji?message:message.replace(/[\p{Extended_Pictographic}\p{Emoji_Modifier}\p{Regional_Indicator}\u200D\uFE0E\uFE0F\u20E3]/gu,"").replace(/[ \t]{2,}/g," ").replace(/^[ \t]+|[ \t]+$/gm,"");
  return `https://api.whatsapp.com/send/?phone=${encodeURIComponent(phone)}&text=${encodeURIComponent(text)}&type=phone_number&app_absent=0`;
}
