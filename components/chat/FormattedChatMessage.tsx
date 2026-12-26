'use client';

import React from 'react';

const TRACKING_ID_REGEX = /^NS-\d{4}-(?:\d{3,6}|XXXX)$/i;
const TRACKING_ID_GLOBAL_REGEX = /\b(NS-\d{4}-(?:\d{3,6}|XXXX))\b/gi;
const HEADING_REGEX = /^#{1,6}\s+(.*)$/;
const UNORDERED_ITEM_REGEX = /^(?:[-*•])\s+(.*)$/;
const ORDERED_ITEM_REGEX = /^\d+\.\s+(.*)$/;

function renderTrackingChips(text: string, keyPrefix: string): React.ReactNode[] {
  const parts = text.split(TRACKING_ID_GLOBAL_REGEX);
  return parts.map((part, idx) => {
    if (!part) return null;
    if (TRACKING_ID_REGEX.test(part)) {
      return (
        <span
          key={`${keyPrefix}-id-${idx}`}
          className="font-mono text-[12px] bg-civic-primary-soft text-civic-primary px-1.5 py-0.5 rounded border border-civic-primary/15 whitespace-nowrap"
        >
          {part.toUpperCase()}
        </span>
      );
    }
    return <React.Fragment key={`${keyPrefix}-t-${idx}`}>{part}</React.Fragment>;
  });
}

/**
 * Safely tokenizes inline Markdown (`**bold**`, `*italic*`, `` `code` ``) and
 * municipal tracking IDs (`NS-2026-1001` / `NS-2026-XXXX`) into React nodes.
 * Unclosed delimiters are preserved verbatim as plain text.
 */
function renderInline(text: string, keyPrefix: string): React.ReactNode[] {
  const nodes: React.ReactNode[] = [];
  let cursor = 0;
  let tokenIndex = 0;

  while (cursor < text.length) {
    // 1. Inline code: `...`
    if (text[cursor] === '`') {
      const closeIdx = text.indexOf('`', cursor + 1);
      if (closeIdx > cursor + 1) {
        const codeContent = text.slice(cursor + 1, closeIdx);
        nodes.push(
          <code
            key={`${keyPrefix}-code-${tokenIndex++}`}
            className="font-mono text-[12px] bg-slate-100 text-civic-text px-1.5 py-0.5 rounded"
          >
            {codeContent}
          </code>
        );
        cursor = closeIdx + 1;
        continue;
      }
      nodes.push(text[cursor]);
      cursor += 1;
      continue;
    }

    // 2. Bold: **...**
    if (text[cursor] === '*' && text[cursor + 1] === '*') {
      const closeIdx = text.indexOf('**', cursor + 2);
      if (closeIdx > cursor + 2) {
        const inner = text.slice(cursor + 2, closeIdx);
        nodes.push(
          <strong
            key={`${keyPrefix}-b-${tokenIndex++}`}
            className="font-semibold text-civic-text"
          >
            {renderInline(inner, `${keyPrefix}-b${tokenIndex}`)}
          </strong>
        );
        cursor = closeIdx + 2;
        continue;
      }
      // Unclosed ** — leave untouched
      nodes.push('**');
      cursor += 2;
      continue;
    }

    // 3. Italic: *...* (must not start with ** or whitespace right after *)
    if (
      text[cursor] === '*' &&
      text[cursor + 1] !== '*' &&
      text[cursor + 1] !== ' ' &&
      text[cursor + 1] !== undefined
    ) {
      let searchFrom = cursor + 1;
      let closeIdx = -1;
      while (searchFrom < text.length) {
        const candidate = text.indexOf('*', searchFrom);
        if (candidate === -1) break;
        // Skip ** sequences inside italic scan
        if (text[candidate + 1] === '*') {
          searchFrom = candidate + 2;
          continue;
        }
        // Avoid closing right after whitespace
        if (text[candidate - 1] !== ' ') {
          closeIdx = candidate;
          break;
        }
        searchFrom = candidate + 1;
      }

      if (closeIdx > cursor + 1) {
        const inner = text.slice(cursor + 1, closeIdx);
        nodes.push(
          <em key={`${keyPrefix}-i-${tokenIndex++}`} className="italic">
            {renderInline(inner, `${keyPrefix}-i${tokenIndex}`)}
          </em>
        );
        cursor = closeIdx + 1;
        continue;
      }
      // Unclosed * — leave untouched
      nodes.push('*');
      cursor += 1;
      continue;
    }

    // 4. Plain text segment up to next special delimiter
    let nextSpecial = text.length;
    for (let i = cursor; i < text.length; i += 1) {
      if (text[i] === '`' || text[i] === '*') {
        nextSpecial = i;
        break;
      }
    }

    const segment = text.slice(cursor, nextSpecial);
    nodes.push(...renderTrackingChips(segment, `${keyPrefix}-s${tokenIndex++}`));
    cursor = nextSpecial;
  }

  return nodes;
}

type Block =
  | { type: 'heading'; text: string }
  | { type: 'ul'; items: string[] }
  | { type: 'ol'; items: string[] }
  | { type: 'paragraph'; lines: string[] };

function parseBlocks(content: string): Block[] {
  const normalized = content.replace(/\r\n/g, '\n').trim();
  if (!normalized) return [];

  const rawLines = normalized.split('\n');
  const blocks: Block[] = [];
  let paragraphLines: string[] = [];
  let listType: 'ul' | 'ol' | null = null;
  let listItems: string[] = [];

  const flushParagraph = () => {
    if (paragraphLines.length > 0) {
      blocks.push({ type: 'paragraph', lines: paragraphLines });
      paragraphLines = [];
    }
  };

  const flushList = () => {
    if (listType && listItems.length > 0) {
      blocks.push({ type: listType, items: listItems });
      listType = null;
      listItems = [];
    }
  };

  for (const rawLine of rawLines) {
    const line = rawLine.trim();

    if (!line) {
      flushParagraph();
      flushList();
      continue;
    }

    const headingMatch = line.match(HEADING_REGEX);
    if (headingMatch) {
      flushParagraph();
      flushList();
      blocks.push({ type: 'heading', text: headingMatch[1].trim() });
      continue;
    }

    const ulMatch = line.match(UNORDERED_ITEM_REGEX);
    if (ulMatch) {
      flushParagraph();
      if (listType !== 'ul') {
        flushList();
        listType = 'ul';
      }
      listItems.push(ulMatch[1]);
      continue;
    }

    const olMatch = line.match(ORDERED_ITEM_REGEX);
    if (olMatch) {
      flushParagraph();
      if (listType !== 'ol') {
        flushList();
        listType = 'ol';
      }
      listItems.push(olMatch[1]);
      continue;
    }

    flushList();
    paragraphLines.push(line);
  }

  flushParagraph();
  flushList();

  return blocks;
}

export interface FormattedChatMessageProps {
  content: string;
}

export default function FormattedChatMessage({
  content,
}: FormattedChatMessageProps) {
  const blocks = parseBlocks(content);

  if (blocks.length === 0) {
    return null;
  }

  return (
    <div className="space-y-1.5">
      {blocks.map((block, blockIdx) => {
        if (block.type === 'heading') {
          return (
            <p
              key={`h-${blockIdx}`}
              className="font-semibold text-civic-text pt-0.5"
            >
              {renderInline(block.text, `h-${blockIdx}`)}
            </p>
          );
        }

        if (block.type === 'ul') {
          return (
            <ul
              key={`ul-${blockIdx}`}
              className="list-disc pl-4 space-y-1"
            >
              {block.items.map((item, itemIdx) => (
                <li key={`ul-${blockIdx}-${itemIdx}`}>
                  {renderInline(item, `ul-${blockIdx}-${itemIdx}`)}
                </li>
              ))}
            </ul>
          );
        }

        if (block.type === 'ol') {
          return (
            <ol
              key={`ol-${blockIdx}`}
              className="list-decimal pl-4 space-y-1"
            >
              {block.items.map((item, itemIdx) => (
                <li key={`ol-${blockIdx}-${itemIdx}`}>
                  {renderInline(item, `ol-${blockIdx}-${itemIdx}`)}
                </li>
              ))}
            </ol>
          );
        }

        return (
          <p key={`p-${blockIdx}`}>
            {block.lines.map((line, lineIdx) => (
              <React.Fragment key={`p-${blockIdx}-${lineIdx}`}>
                {renderInline(line, `p-${blockIdx}-${lineIdx}`)}
                {lineIdx < block.lines.length - 1 && <br />}
              </React.Fragment>
            ))}
          </p>
        );
      })}
    </div>
  );
}
