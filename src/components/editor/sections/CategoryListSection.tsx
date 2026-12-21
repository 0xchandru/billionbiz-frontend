import React from 'react';
import { ArrowRight } from 'lucide-react';

const DEFAULT_CATEGORIES = [
  { name: 'Furniture', count: '24 items', image: 'https://images.unsplash.com/photo-1555041469-a586c61ea9bc?w=500&h=500&fit=crop' },
  { name: 'Decor', count: '42 items', image: 'https://images.unsplash.com/photo-1578500494198-246f612d3b3d?w=500&h=500&fit=crop' },
  { name: 'Lighting', count: '18 items', image: 'https://images.unsplash.com/photo-1513694203232-719a280e022f?w=500&h=500&fit=crop' },
  { name: 'Textiles', count: '31 items', image: 'https://images.unsplash.com/photo-1616627547584-bf28cee262db?w=500&h=500&fit=crop' },
];

const CategoryListSection: React.FC<{ props: Record<string, any> }> = ({ props }) => {
  const { device } = props;
  const isMobile = device === 'mobile';
  const isTablet = device === 'tablet';

  const heading = props.heading ?? 'Shop by Category';
  const layout = props.selectedLayout ?? props.layout ?? 'grid';
  const categories = Array.isArray(props.categories) && props.categories.length > 0 ? props.categories : DEFAULT_CATEGORIES;

  const bgColor = props.bgColor || props.backgroundColor || 'var(--theme-bg-section, var(--theme-background, #ffffff))';
  const headingColor = props.headingColor || 'var(--theme-text-heading, #0f172a)';
  const textColor = props.textColor || 'var(--theme-text-heading, #0f172a)';
  const cardBg = props.cardBg || 'var(--theme-bg-card, #f8fafc)';

  const columns = isMobile ? 2 : isTablet ? 3 : Math.min(4, Math.max(2, categories.length));

  return (
    <section
      style={{
        width: '100%',
        backgroundColor: bgColor,
        background: bgColor,
        position: 'relative',
        ...props._marginStyle,
      }}
    >
      <div
        style={{
          padding: isMobile ? '36px 20px' : '64px 48px',
          maxWidth: props._layoutWidth ?? '100%',
          margin: '0 auto',
          ...props._paddingStyle,
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '28px' }}>
          <h2
            style={{
              margin: 0,
              fontSize: isMobile ? '26px' : '36px',
              fontWeight: 700,
              letterSpacing: '-0.8px',
              color: headingColor,
              fontFamily: 'var(--theme-font-heading), sans-serif',
            }}
          >
            {heading}
          </h2>
        </div>

        <div
          style={
            layout === 'carousel'
              ? {
                  display: 'flex',
                  gap: '20px',
                  overflowX: 'auto',
                  paddingBottom: '12px',
                  scrollSnapType: 'x mandatory',
                }
              : {
                  display: 'grid',
                  gridTemplateColumns: `repeat(${columns}, minmax(0, 1fr))`,
                  gap: isMobile ? '14px' : '22px',
                }
          }
        >
          {categories.map((cat: any, idx: number) => (
            <div
              key={idx}
              style={{
                borderRadius: 'var(--theme-radius-md, 14px)',
                backgroundColor: cardBg,
                border: '1px solid var(--theme-border-default, #e2e8f0)',
                overflow: 'hidden',
                cursor: 'pointer',
                minWidth: layout === 'carousel' ? (isMobile ? '200px' : '250px') : undefined,
                scrollSnapAlign: layout === 'carousel' ? 'start' : undefined,
                transition: 'transform 0.2s ease',
              }}
            >
              <div style={{ aspectRatio: '4 / 3', overflow: 'hidden', backgroundColor: '#f1f5f9' }}>
                <img
                  src={cat.image}
                  alt={cat.name || 'Category'}
                  style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }}
                />
              </div>
              <div style={{ padding: '14px 16px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '8px' }}>
                <div>
                  <div style={{ fontSize: '15px', fontWeight: 700, color: textColor, fontFamily: 'var(--theme-font-heading), sans-serif' }}>
                    {cat.name || 'Category'}
                  </div>
                  {cat.count && (
                    <div style={{ fontSize: '12px', color: 'var(--theme-text-muted, #64748b)' }}>{cat.count}</div>
                  )}
                </div>
                <ArrowRight size={16} color="var(--theme-brand-primary, #0f172a)" />
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
};

export default CategoryListSection;
