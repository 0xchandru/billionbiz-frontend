import React from 'react';
import { RenderedPlatformIcon } from '../ui/IconPickerControl';

const DEFAULT_ITEMS = [
  {
    icon: { name: 'Truck', position: 'top', size: 22 },
    title: 'Fast Free Shipping',
    description: 'Complimentary express delivery on qualifying orders.',
  },
  {
    icon: { name: 'ShieldCheck', position: 'top', size: 22 },
    title: '2-Year Quality Warranty',
    description: 'Engineered for durability and backed by full coverage.',
  },
  {
    icon: { name: 'RefreshCw', position: 'top', size: 22 },
    title: '30-Day Easy Returns',
    description: 'Stress-free exchanges and instant store credit options.',
  },
  {
    icon: { name: 'Headphones', position: 'top', size: 22 },
    title: '24/7 Concierge Support',
    description: 'Real specialists ready to assist before and after checkout.',
  },
];

const ValuePropositionSection: React.FC<{ props: Record<string, any> }> = ({ props }) => {
  const { device } = props;
  const isMobile = device === 'mobile';
  const isTablet = device === 'tablet';

  const heading = props.heading ?? '';
  const layout = props.selectedLayout ?? props.layout ?? 'cards';
  const items = Array.isArray(props.items) && props.items.length > 0 ? props.items : DEFAULT_ITEMS;

  const bgColor = props.bgColor || props.backgroundColor || 'var(--theme-bg-surface, var(--theme-background, #ffffff))';
  const cardBg = props.cardBg || 'var(--theme-bg-card, #f8fafc)';
  const borderColor = props.borderColor || 'var(--theme-border-default, #e2e8f0)';
  const headingColor = props.headingColor || 'var(--theme-text-heading, #0f172a)';
  const textColor = props.textColor || 'var(--theme-text-body, #475569)';
  const iconColor = props.iconColor || 'var(--theme-brand-primary, #0f172a)';

  const columns = isMobile ? 1 : isTablet ? Math.min(2, items.length) : Math.min(4, items.length);

  return (
    <section
      style={{
        width: '100%',
        backgroundColor: bgColor,
        background: bgColor,
        borderTop: layout === 'strip' ? `1px solid ${borderColor}` : undefined,
        borderBottom: layout === 'strip' ? `1px solid ${borderColor}` : undefined,
        ...props._marginStyle,
      }}
    >
      <div
        style={{
          padding: isMobile ? '28px 20px' : layout === 'strip' ? '28px 48px' : '56px 48px',
          maxWidth: props._layoutWidth ?? '100%',
          margin: '0 auto',
          ...props._paddingStyle,
        }}
      >
        {heading && (
          <h2
            style={{
              margin: '0 0 28px 0',
              fontSize: isMobile ? '24px' : '32px',
              fontWeight: 700,
              color: headingColor,
              textAlign: 'center',
              fontFamily: 'var(--theme-font-heading), sans-serif',
            }}
          >
            {heading}
          </h2>
        )}

        <div
          style={{
            display: 'grid',
            gridTemplateColumns: `repeat(${columns}, minmax(0, 1fr))`,
            gap: isMobile ? '14px' : '20px',
          }}
        >
          {items.map((item: any, idx: number) => {
            const iconVal = typeof item.icon === 'string' ? { name: item.icon } : item.icon;
            return (
              <div
                key={idx}
                style={{
                  display: 'flex',
                  flexDirection: layout === 'strip' ? 'row' : 'column',
                  alignItems: layout === 'strip' ? 'flex-start' : 'center',
                  textAlign: layout === 'strip' ? 'left' : 'center',
                  gap: '12px',
                  padding: layout === 'strip' ? '12px 14px' : '24px 20px',
                  borderRadius: 'var(--theme-radius-md, 12px)',
                  backgroundColor: layout === 'strip' ? 'transparent' : cardBg,
                  border: layout === 'strip' ? 'none' : `1px solid ${borderColor}`,
                }}
              >
                <div
                  style={{
                    width: '42px',
                    height: '42px',
                    borderRadius: '10px',
                    backgroundColor: 'rgba(15, 23, 42, 0.05)',
                    color: iconColor,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    flexShrink: 0,
                  }}
                >
                  <RenderedPlatformIcon
                    iconType={iconVal?.iconType || iconVal?.name}
                    customIconUrl={iconVal?.customIconUrl || iconVal?.customUrl}
                    size={iconVal?.iconSize || iconVal?.size || 20}
                  />
                </div>
                <div style={{ minWidth: 0 }}>
                  <h3
                    style={{
                      margin: '0 0 4px 0',
                      fontSize: '15px',
                      fontWeight: 700,
                      color: headingColor,
                      fontFamily: 'var(--theme-font-heading), sans-serif',
                    }}
                  >
                    {item.title || 'Highlight'}
                  </h3>
                  {item.description && (
                    <p
                      style={{
                        margin: 0,
                        fontSize: '13px',
                        lineHeight: 1.5,
                        color: textColor,
                        opacity: 0.85,
                      }}
                    >
                      {item.description}
                    </p>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
};

export default ValuePropositionSection;
