// 에디터(contentEditable)의 DOM과 저장하는 본문 블록 사이의 변환.
import type { Inline, MemoBlock } from "./memos";

const BLOCKS = "h1, h2, h3, h4, h5, h6, p, div, ul, ol, li";

function inlineOf(nodes: Node[]): Inline[] {
  const parts: { text: string; bold: boolean }[] = [];
  const walk = (node: Node, bold: boolean) => {
    let text = "";
    if (node.nodeType === Node.TEXT_NODE) text = node.textContent ?? "";
    else if (node instanceof HTMLElement) {
      if (node.tagName === "BR") text = "\n";
      else {
        const weight = node.style.fontWeight;
        const isBold = weight
          ? weight === "bold" || Number(weight) >= 600
          : bold || node.matches("b, strong");
        node.childNodes.forEach((child) => walk(child, isBold));
        return;
      }
    }
    if (!text) return;
    text = text.replace(/ /g, " ");
    const last = parts.at(-1);
    if (last && last.bold === bold) last.text += text;
    else parts.push({ text, bold });
  };
  nodes.forEach((node) => walk(node, false));

  if (!parts.map((p) => p.text).join("").trim()) return [];
  // 브라우저가 줄 끝에 넣는 <br>은 버린다.
  const last = parts[parts.length - 1];
  last.text = last.text.replace(/\n+$/, "");
  return parts
    .filter((p) => p.text)
    .map((p) => (p.bold ? { bold: p.text } : p.text));
}

function inlineNodes(content: Inline[]): Node[] {
  return content.flatMap((part) => {
    const lines = (typeof part === "string" ? part : part.bold).split("\n");
    const nodes = lines.flatMap<Node>((line, i) => [
      ...(i > 0 ? [document.createElement("br")] : []),
      document.createTextNode(line),
    ]);
    if (typeof part === "string") return nodes;
    const bold = document.createElement("b");
    bold.append(...nodes);
    return [bold];
  });
}

/** serializeBody의 반대. 저장된 블록을 에디터에 넣을 DOM으로 바꾼다. */
export function bodyToNodes(body: MemoBlock[]): Node[] {
  return body.map((block) => {
    if (block.type === "list") {
      const list = document.createElement("ul");
      for (const item of block.items) {
        const li = document.createElement("li");
        li.append(...inlineNodes(item));
        list.append(li);
      }
      return list;
    }
    const element = document.createElement(block.type);
    if (block.type === "p") element.append(...inlineNodes(block.content));
    else element.textContent = block.text;
    return element;
  });
}

/** 에디터(contentEditable)의 내용을 상세 화면이 그리는 블록으로 바꾼다. */
export function serializeBody(root: HTMLElement): MemoBlock[] {
  const blocks: MemoBlock[] = [];
  let loose: Node[] = [];
  const flush = () => {
    const content = inlineOf(loose);
    if (content.length) blocks.push({ type: "p", content });
    loose = [];
  };
  const visit = (parent: Node) => {
    parent.childNodes.forEach((node) => {
      if (!(node instanceof HTMLElement) || !node.matches(BLOCKS)) {
        loose.push(node);
        return;
      }
      flush();
      if (node.matches("h1, h2, h3, h4, h5, h6")) {
        const text = node.textContent?.trim();
        if (text)
          blocks.push({ type: node.matches("h1, h2") ? "h2" : "h3", text });
      } else if (node.matches("ul, ol")) {
        const items = Array.from(node.querySelectorAll("li"), (li) =>
          inlineOf(Array.from(li.childNodes)),
        ).filter((item) => item.length);
        if (items.length) blocks.push({ type: "list", items });
      } else {
        visit(node);
        flush();
      }
    });
  };
  visit(root);
  flush();
  return blocks;
}
