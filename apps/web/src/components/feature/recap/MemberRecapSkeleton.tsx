'use client';

import { useContext } from 'react';
import SkeletonElement from '@/components/common/SkeletonElement';
import { AuthContext } from '@/components/layout/AuthWrapper';

/*
 * Fills the screen for members, so the recap below does not show up first and
 * jump away. Visitors who are not signed in have nothing to wait for.
 */
const MemberRecapSkeleton = () => {
  const { user } = useContext(AuthContext);
  return user ? (
    <SkeletonElement className="h-screen mb-12 bg-recap-hero" />
  ) : null;
};

export default MemberRecapSkeleton;
