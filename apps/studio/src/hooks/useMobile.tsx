import { useEffect, useMemo, useState } from 'react';

type UseMobileReturn = {
  isMobile: boolean;
  isTablet: boolean;
  toggleMobile: () => void;
  toggleTablet: () => void;
};

type UseMobileOrTabProps = {
  from?: 'xs' | 'sm' | 'md' | 'lg' | 'xl';
  move?: 'up' | 'down' | 'exact';
};

const breakpoints: Record<string, number> = {
  xs: 0,
  sm: 600,
  md: 900,
  lg: 1200,
  xl: 1536,
};

const useMobileOrTab = ({
  from = 'lg',
  move = 'down',
}: UseMobileOrTabProps): UseMobileReturn => {
  const [state, setState] = useState({
    isMobile: false,
    isTablet: false,
  });

  const calcDevice = useMemo(() => {
    const width = window.innerWidth;
    let isMobile = false;
    let isTablet = false;
    if (move === 'down') {
      isMobile = width < breakpoints[from];
      isTablet = width >= breakpoints['sm'] && width < breakpoints['md'];
    } else if (move === 'up') {
      isMobile = width >= breakpoints[from];
      isTablet = width >= breakpoints['md'] && width < breakpoints['lg'];
    } else {
      isMobile = width === breakpoints[from];
      isTablet = width === breakpoints['md'];
    }
    return { isMobile, isTablet };
  }, [from, move]);

  useEffect(() => {
    const handleResize = () => {
      const { isMobile, isTablet } = calcDevice;
      setState((prev) =>
        prev.isMobile !== isMobile || prev.isTablet !== isTablet
          ? { isMobile, isTablet }
          : prev
      );
    };
    handleResize();
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, [calcDevice]);

  const toggleMobile = () => {
    setState((prev) => ({ ...prev, isMobile: !prev.isMobile }));
  };

  const toggleTablet = () => {
    setState((prev) => ({ ...prev, isTablet: !prev.isTablet }));
  };

  return {
    isMobile: state.isMobile,
    isTablet: state.isTablet,
    toggleMobile,
    toggleTablet,
  };
};

export default useMobileOrTab;
