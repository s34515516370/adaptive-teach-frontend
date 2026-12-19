import { useEffect, useMemo, useState, type ReactNode } from 'react';
import { Command } from 'cmdk';
import { ArrowRightOutlined, SearchOutlined } from '@ant-design/icons';

export interface PaletteAction {
  id: string;
  label: string;
  group?: string;
  hint?: string;
  keywords?: string;
  icon?: ReactNode;
  onSelect: () => void;
}

/**
 * ⌘K palette over cmdk. Pages register navigation + actions; cmdk handles
 * fuzzy filtering, roving focus and Escape/arrow-key behaviour.
 */
export function CommandPalette({
  open,
  onOpenChange,
  actions,
  placeholder = '搜索页面、动作或文档…',
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  actions: PaletteAction[];
  placeholder?: string;
}) {
  const groups = useMemo(() => {
    const map = new Map<string, PaletteAction[]>();
    for (const action of actions) {
      const key = action.group ?? '跳转';
      map.set(key, [...(map.get(key) ?? []), action]);
    }
    return [...map.entries()];
  }, [actions]);

  return (
    <Command.Dialog
      open={open}
      onOpenChange={onOpenChange}
      label="命令面板"
      className="cmdk-root"
      overlayClassName="cmdk-overlay"
      contentClassName="cmdk-dialog"
    >
      <div className="cmdk-input-row">
        <SearchOutlined className="cmdk-input-icon" />
        <Command.Input className="cmdk-input" placeholder={placeholder} autoFocus />
        <kbd className="cmdk-kbd">ESC</kbd>
      </div>
      <Command.List className="cmdk-list">
        <Command.Empty className="cmdk-empty">没有匹配的页面或动作</Command.Empty>
        {groups.map(([group, items]) => (
          <Command.Group key={group} heading={group} className="cmdk-group">
            {items.map((action) => (
              <Command.Item
                key={action.id}
                value={`${action.label} ${action.keywords ?? ''}`}
                className="cmdk-item"
                onSelect={() => {
                  onOpenChange(false);
                  action.onSelect();
                }}
              >
                <span className="cmdk-item-icon">{action.icon ?? <ArrowRightOutlined />}</span>
                <span className="cmdk-item-label">{action.label}</span>
                {action.hint ? <span className="cmdk-item-hint">{action.hint}</span> : null}
              </Command.Item>
            ))}
          </Command.Group>
        ))}
      </Command.List>
      <div className="cmdk-footer">
        <span><kbd>↑</kbd><kbd>↓</kbd> 选择</span>
        <span><kbd>↵</kbd> 打开</span>
        <span><kbd>⌘K</kbd> 唤起</span>
      </div>
    </Command.Dialog>
  );
}

/** Browser-level shortcut: Ctrl+K on Windows/Linux, ⌘K on macOS. */
export function usePaletteHotkey(onOpen: () => void) {
  useEffect(() => {
    const handler = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault();
        onOpen();
      }
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [onOpen]);
}

/** Local open state helper kept beside the palette for shell usage. */
export function usePaletteState() {
  const [open, setOpen] = useState(false);
  usePaletteHotkey(() => setOpen(true));
  return { open, setOpen };
}
