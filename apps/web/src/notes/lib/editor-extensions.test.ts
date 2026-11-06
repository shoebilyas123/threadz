import { Editor } from '@tiptap/core';
import { afterEach, describe, expect, it } from 'vitest';
import { buildEditorExtensions } from './editor-extensions';
import { getMarkdown } from './get-markdown';

let editor: Editor | undefined;

function createEditor(markdown = ''): Editor {
  editor = new Editor({ extensions: buildEditorExtensions(), content: markdown });
  return editor;
}

afterEach(() => {
  editor?.destroy();
  editor = undefined;
});

function nodeTypes(e: Editor): (string | undefined)[] {
  return e.getJSON().content?.map((node) => node.type) ?? [];
}

describe('buildEditorExtensions', () => {
  it('turns a heading command into a real heading node, not styled plain text', () => {
    const e = createEditor('Hello');
    e.chain().selectAll().setNode('heading', { level: 2 }).run();

    expect(e.getJSON().content?.[0]?.type).toBe('heading');
    expect(getMarkdown(e)).toBe('## Hello');
  });

  it('parses a pasted/typed Markdown bullet list into a real bulletList node', () => {
    // tiptap-markdown parses any string passed to insertContent/setContent as Markdown
    // (not HTML) once it is registered - this is what makes paste-as-markdown work.
    const e = createEditor('- one\n- two');

    expect(nodeTypes(e)).toContain('bulletList');
    expect(getMarkdown(e)).toContain('- one\n- two');
  });

  it('parses Markdown blockquote syntax into a real blockquote node', () => {
    const e = createEditor('> quoted');

    expect(nodeTypes(e)).toContain('blockquote');
    expect(getMarkdown(e)).toContain('> quoted');
  });

  it('parses a fenced Markdown code block into a real codeBlock node', () => {
    const e = createEditor('```\nconst x = 1;\n```');

    expect(nodeTypes(e)).toContain('codeBlock');
    expect(getMarkdown(e)).toContain('const x = 1;');
  });

  it('creates a real taskList/taskItem structure, not a plain bullet list', () => {
    const e = createEditor();
    e.chain().toggleTaskList().insertContent('todo').run();

    expect(e.getJSON().content?.[0]?.type).toBe('taskList');
    expect(getMarkdown(e)).toContain('- [ ] todo');
  });

  it('inserts a real table structure via the Table extension', () => {
    const e = createEditor();
    e.chain().insertTable({ rows: 2, cols: 2, withHeaderRow: true }).run();

    expect(e.getJSON().content?.[0]?.type).toBe('table');
  });

  it('loads an initial Markdown string as real structured nodes, not literal text', () => {
    const e = createEditor('# Title\n\n- a\n- b');

    const types = e.getJSON().content?.map((node) => node.type);
    expect(types).toEqual(['heading', 'bulletList']);
  });
});
