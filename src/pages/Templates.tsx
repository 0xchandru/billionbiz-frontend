import React from 'react';
import { StoreTemplatesGallery } from '../components/editor/templates/StoreTemplatesGallery';

const Templates: React.FC = () => {
  return (
    <div style={{ padding: '28px 32px', maxWidth: '1320px', margin: '0 auto', width: '100%', boxSizing: 'border-box' }}>
      <StoreTemplatesGallery mode="page" />
    </div>
  );
};

export default Templates;
