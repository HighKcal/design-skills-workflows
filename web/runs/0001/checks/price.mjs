// Integer prices computed from the brief. The 20% break is on all sheets, paper only.
export const papers = ['백색 면지','귀리 재생지']
export const inks = ['먹','군청','형광 주홍']
export const sides = ['단면','양면']
export function total(paper,ink,face,quantity) {
  if (!Number.isInteger(quantity) || quantity<50 || quantity>500 || quantity%10) return null
  const base = [120,160][papers.indexOf(paper)]
  const material = base * quantity
  const cut = quantity>=200 ? material/5 : 0
  const color = [0,30,30][inks.indexOf(ink)] * quantity
  const reverse = [0,50][sides.indexOf(face)] * quantity
  return 8000 + material - cut + color + reverse
}
