import { useState } from "react";
import { RibbonTab } from "./RibbonTab";
import { HomeTab } from "./tabs/home/HomeTab";

const tabs = [
  { id: "home", label: "Home", component: HomeTab },
];

export function Ribbon() {
  const [activeTab, setActiveTab] = useState(tabs[0]);
  const Panel = activeTab.component;

  return (
    <section aria-label="Workbook ribbon" className="shrink-0 border border-divider text-navigation">
      <div className="flex overflow-x-auto border-b border-divider">
        {tabs.map((tab) => (
          <RibbonTab
            key={tab.id}
            label={tab.label}
            active={tab.id === activeTab.id}
            onClick={() => setActiveTab(tab)}
          />
        ))}
      </div>
      <div className="flex divide-x divide-divider overflow-x-auto bg-panel py-2">
        <Panel />
      </div>
    </section>
  );
}
