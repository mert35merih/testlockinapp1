export const palettes = {
 aurora: ['#6C4DFF','#E4388A','#5A3BEF','#B3A6FF'],
 sunset: ['#E8590C','#D6246E','#C2410C','#FFB27A'],
 ocean: ['#0B6EF0','#00A3C4','#0B5FD1','#7DB8FF'],
 forest: ['#0E9F6E','#5FA80F','#0B7D57','#6EE7B7'],
 mono: ['#4A4A5E','#7A7A92','#3A3A4E','#C8C8DC'],
};
export function getTheme(dark:boolean, palette:string){
 const [a1,a2,lightAccent,darkAccent]=palettes[palette as keyof typeof palettes] || palettes.aurora;
 return {bg:dark?'#0A0918':'#F5F3FF',card:dark?'#211D35':'#FFFFFF',text:dark?'#F3F1FF':'#17132F',muted:dark?'#a7a4c9':'#6a6788',border:dark?'#FFFFFF20':'#503CA024',accent:lightAccent,soft:a1+(dark?'45':'21'),glow:a1+(dark?'45':'65'),glow2:a2+(dark?'35':'45')};
}
