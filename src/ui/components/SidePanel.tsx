/**
 * Component: SidePanel (UI layer)
 * Gedit-style side panel listing the open tabs
 */

interface SidePanelProps {
  tabs: ReadonlyArray<{ id: string; name: string; encrypted: boolean }>;
  activeIndex: number;
  onSwitch: (index: number) => void;
}

export function SidePanel(props: SidePanelProps) {
  return (
    <aside className="gedit-side-panel">
      <div className="gedit-side-panel-header">Open Tabs</div>
      <div className="gedit-side-panel-content">
        {props.tabs.map((tab, i) => (
          <button
            key={tab.id}
            className={`gedit-file-item ${i === props.activeIndex ? 'active' : ''}`}
            onClick={() => props.onSwitch(i)}
          >
            <span className="gedit-file-name">{tab.encrypted ? '[locked] ' : ''}{tab.name}</span>
          </button>
        ))}
      </div>
    </aside>
  );
}
