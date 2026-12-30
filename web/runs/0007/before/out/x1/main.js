"use strict";

const bags = [
  {
    code: "DT-17", name: "물총새", price: "34,000원", cm: [22, 14, 16],
    features: "세 면 지퍼 · 짧은 손잡이", use: "반찬통 두 개를 나란히",
    appearance: "짧은 손잡이가 달린 네모난 노란 가방 앞에 긴 부리의 물총새가 앉아 있어요.",
    handling: "세 면의 지퍼를 열면 뚜껑이 활짝 젖혀져요. 반찬통 두 개를 나란히 넣고 꺼내기 좋아요.",
    care: "바닥판을 빼고 손세탁하세요."
  },
  {
    code: "DT-21", name: "뜸부기", price: "34,000원", cm: [22, 14, 16],
    features: "자석 단추 · 긴 어깨끈", use: "자전거를 끌 때 편하게",
    appearance: "초록 가방의 둥근 덮개 끝에 뜸부기가 걸어가요.",
    handling: "한 손으로 자석 단추를 열 수 있어요. 긴 끈으로 어깨에 메면 자전거를 끌 때 편해요.",
    care: "끈을 떼고 손세탁하세요."
  },
  {
    code: "DT-36", name: "왜가리", price: "38,000원", cm: [14, 14, 26],
    features: "조임끈 · 키 큰 복주머니", use: "보온 죽통을 세워서",
    appearance: "키 큰 주홍빛 복주머니 옆솔기를 따라 왜가리가 긴 목을 뻗고 있어요.",
    handling: "보온 죽통을 세워 넣기 좋아요. 가방 윗부분을 양쪽 끈으로 당겨 조여 주세요.",
    care: "안감만 뒤집어 물수건으로 닦으세요."
  },
  {
    code: "DT-42", name: "제비", price: "38,000원", cm: [28, 18, 12],
    features: "양쪽 손잡이 · 넓은 바닥", use: "긴 김밥 통을 눕혀서",
    appearance: "낮고 넓은 푸른 가방의 윗면에 제비 한 쌍이 날아요.",
    handling: "김밥 한 줄을 길게 담은 통도 눕혀 갈 수 있어요. 양쪽 손잡이를 모아 들어 주세요.",
    care: "겉감은 마른 솔로 털어 주세요."
  }
];

const el = id => document.getElementById(id);
const choices = el("choices");
const tray = document.querySelector(".tray");
const download = el("save-file");
const dialog = el("details");
const product = code => bags.find(bag => bag.code === code);

const icon = (id, className = "icon") =>
  `<svg class="${className}" aria-hidden="true"><use href="#${id}"/></svg>`;
const illustration = (bag, withCaption = false) => {
  const description = withCaption ? 'aria-hidden="true"' : `role="img" aria-label="${bag.appearance}"`;
  return `<svg class="picture" viewBox="0 0 280 220" ${description}><use href="#${bag.code}"/></svg>`;
};

choices.innerHTML = bags.map(bag => `
  <article class="bag" aria-labelledby="name-${bag.code}">
    <label class="choice">
      <input type="radio" name="bag" autocomplete="off" value="${bag.code}"
        aria-labelledby="name-${bag.code} code-${bag.code}"
        aria-describedby="price-${bag.code} size-${bag.code} features-${bag.code} use-${bag.code}">
      ${icon("check", "check")}
      <span class="code" id="code-${bag.code}">${bag.code}</span>
      ${illustration(bag)}
      <span class="info">
        <span class="title-line">
          <strong class="name" id="name-${bag.code}">${bag.name}</strong>
          <span class="price" id="price-${bag.code}">${bag.price}</span>
        </span>
        <span class="size" id="size-${bag.code}">
          <span class="sr">안쪽 바닥 가로, 세로, 가방 높이 </span>${bag.cm.join(" × ")} <small>cm</small>
        </span>
        <span class="features" id="features-${bag.code}">${bag.features}</span>
        <span class="use" id="use-${bag.code}">${bag.use}</span>
      </span>
    </label>
    <button type="button" class="more" data-open="${bag.code}" aria-haspopup="dialog"
      aria-label="${bag.name} 상세 보기">상세 보기 ${icon("plus")}</button>
  </article>`).join("");

// A draft may change freely. Only the saved bag supplies the file contents.
let saved = product("DT-21");
let draft = saved;

function noteText(bag) {
  return [
    "들참 · 내 가방 쪽지",
    "",
    "새 이름  " + bag.name,
    "품번  " + bag.code,
    "판매가  " + bag.price,
    "안쪽 치수  " + bag.cm.join("×") + " cm (바닥 가로 × 세로 × 가방 높이)",
    "찾는 법  " + bag.appearance,
    "손질법  " + bag.care,
    ""
  ].join("\r\n");
}

function showSaved() {
  el("saved").textContent = saved.name;
  el("saved-code").textContent = saved.code;
  download.download = `들참-${saved.code}.txt`;
  download.href = "data:text/plain;charset=utf-8," + encodeURIComponent(noteText(saved));
  download.setAttribute("aria-label", `쪽지 받기 TXT · ${saved.name} ${saved.code}`);
}

function showDraft(message) {
  const changed = saved !== draft;
  choices.querySelector(`input[value="${draft.code}"]`).checked = true;
  el("draft").textContent = draft.name;
  tray.classList.toggle("changed", changed);
  el("status").textContent = changed ? "미적용" : "적용됨";
  el("apply").setAttribute("aria-disabled", String(!changed));
  el("cancel").setAttribute("aria-disabled", String(!changed));
  el("feedback").textContent = message;
}

choices.addEventListener("change", event => {
  if (!event.target.matches('input[name="bag"]')) return;
  draft = product(event.target.value);
  showDraft(draft === saved
    ? `${saved.name} 선택, 이미 쪽지에 적혀 있어요.`
    : `${draft.name} 선택, 아직 적용하지 않았어요. 현재 쪽지는 ${saved.name}입니다.`);
});

el("cancel").addEventListener("click", () => {
  if (draft === saved) return;
  draft = saved;
  showDraft(`선택을 취소했어요. ${saved.name} 쪽지를 유지합니다.`);
});

el("apply").addEventListener("click", () => {
  if (draft === saved) return;
  saved = draft;
  showSaved();
  showDraft(`쪽지에 ${saved.name} ${saved.code} 적용을 마쳤어요.`);
});

showSaved();
showDraft("");
window.addEventListener("pageshow", () => showDraft(""));

// Looking at a bag never edits either choice. A native modal handles the focus trap.
let opener;
let hasEntry = false;
let closing = false;

function inspect(button, fromHistory = false) {
  opener = button;
  const key = button.dataset.open;
  const content = el("dialog-content");
  const bag = product(key);
  if (bag) {
    el("dialog-title").textContent = bag.name + " 상세";
    content.innerHTML = `
      ${illustration(bag, true)}
      <div class="identity title-line">
        <span class="code">${bag.code}</span><strong class="price">${bag.price}</strong>
      </div>
      <p>${bag.appearance}</p>
      <dl>
        <dt>안쪽 치수 <span>(바닥 가로 × 세로 × 높이)</span></dt>
        <dd>${bag.cm.join(" × ")} cm</dd>
        <dt>담고 들기</dt><dd>${bag.handling}</dd>
        <dt>손질법</dt><dd>${bag.care}</dd>
      </dl>`;
  } else {
    el("dialog-title").textContent = "치수 보는 법";
    content.replaceChildren(el("dimensions").content.cloneNode(true));
  }
  dialog.showModal();
  dialog.scrollTop = 0;
  hasEntry = fromHistory;
  if (!fromHistory) {
    try {
      history.pushState({ deulchamDetail: key }, "");
      hasEntry = true;
    } catch {
      // Local viewers can deny history writes. Close and Escape still work.
    }
  }
}

function dismiss() {
  hasEntry = false;
  closing = false;
  if (!dialog.open) return;
  dialog.close();
  opener.focus({ preventScroll: true });
  scheduleReveal(opener);
}

function requestClose() {
  if (closing) return;
  if (hasEntry && history.state?.deulchamDetail) {
    closing = true;
    history.back();
  } else {
    dismiss();
  }
}

document.querySelectorAll("[data-open]").forEach(button =>
  button.addEventListener("click", () => inspect(button)));
dialog.querySelectorAll("[data-close]").forEach(button =>
  button.addEventListener("click", requestClose));
dialog.addEventListener("cancel", event => {
  event.preventDefault();
  requestClose();
});
function outside(event) {
  const bounds = dialog.getBoundingClientRect();
  return event.clientX < bounds.left || event.clientX > bounds.right ||
    event.clientY < bounds.top || event.clientY > bounds.bottom;
}
let startedOutside = false;
dialog.addEventListener("pointerdown", event => {
  startedOutside = event.target === dialog && outside(event);
});
dialog.addEventListener("click", event => {
  if (event.target === dialog && startedOutside && outside(event)) requestClose();
  startedOutside = false;
});
window.addEventListener("popstate", event => {
  const key = event.state?.deulchamDetail;
  if (key === "size" || product(key)) {
    inspect(document.querySelector(`[data-open="${key}"]`), true);
  } else {
    dismiss();
  }
});

// Keep keyboard targets in the visible part of the grid, above the sticky note.
const root = document.documentElement;
new ResizeObserver(() => {
  root.style.setProperty("--foot", tray.offsetHeight + "px");
}).observe(tray);

let keyboard = false;
let pointerSequence = 0;
window.addEventListener("pointerdown", () => {
  keyboard = false;
  pointerSequence++;
}, true);
window.addEventListener("keydown", () => { keyboard = true; }, true);

function reveal(control) {
  if (!control || dialog.open || tray.contains(control)) return;
  const target = control.closest(".choice") || control;
  const sticky = getComputedStyle(tray).position === "sticky";
  const bottom = (sticky ? tray.getBoundingClientRect().top : innerHeight) - 8;
  const box = target.getBoundingClientRect();
  if (box.top < 8 || box.height > bottom - 8) {
    window.scrollBy(0, box.top - 8);
  } else if (box.bottom > bottom) {
    window.scrollBy(0, box.bottom - bottom);
  }
}

// History may restore an old scroll position after popstate, especially after rotation.
// Wait until the next frame, unless the visitor has already pressed another target.
function scheduleReveal(control) {
  const sequence = pointerSequence;
  requestAnimationFrame(() => {
    if (sequence === pointerSequence && document.activeElement === control) reveal(control);
  });
}

document.addEventListener("focusin", event => {
  if (keyboard && !dialog.open) scheduleReveal(event.target);
});
