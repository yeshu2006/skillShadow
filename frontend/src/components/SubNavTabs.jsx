import React from 'react';
import { Link, useLocation } from 'react-router-dom';

export default function SubNavTabs({ tabs }) {
  const location = useLocation();
  return (
    <div className="subnav-tabs" role="navigation" aria-label="Section Navigation">
      {tabs.map((tab) => {
        const isActive = location.pathname === tab.to;
        return (
          <Link key={tab.to} to={tab.to} className={`subnav-tab ${isActive ? 'active' : ''}`}>
            {tab.label}
          </Link>
        );
      })}
    </div>
  );
}
