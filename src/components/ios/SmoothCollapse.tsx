import React from 'react';

interface SmoothCollapseProps {
  open: boolean;
  children: React.ReactNode;
  className?: string;
}

/** GPU-accelerated smooth iOS accordion container (320ms cubic-bezier spring) */
export const SmoothCollapse: React.FC<SmoothCollapseProps> = ({
  open,
  children,
  className = '',
}) => {
  return (
    <div className={`ios-collapse ${className}`} data-open={open ? 'true' : 'false'}>
      <div className="ios-collapse-inner">{children}</div>
    </div>
  );
};
