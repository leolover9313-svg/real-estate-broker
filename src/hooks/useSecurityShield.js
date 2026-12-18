import { useEffect, useMemo, useState } from 'react';

function isEditableElement(target) {
  if (!target || typeof target.closest !== 'function') return false;
  return Boolean(target.closest('input, textarea, [contenteditable="true"]'));
}

export function useSecurityShield({
  isAdmin = false,
  allowUserCopy = false,
  allowUserScreenshot = false,
  userEmail = '',
}) {
  const [windowBlurredForCapture, setWindowBlurredForCapture] = useState(false);

  const effectiveAllowCopy = isAdmin || allowUserCopy;
  const effectiveAllowScreenshot = isAdmin || allowUserScreenshot;

  const watermarkLabel = useMemo(() => {
    const accountText = userEmail ? userEmail : '訪客體驗';
    return `${accountText}・菜鳥私塾嚴禁外流`;
  }, [userEmail]);

  useEffect(() => {
    if (typeof document === 'undefined') return;
    if (effectiveAllowCopy) {
      document.body.classList.add('allow-copy-mode');
    } else {
      document.body.classList.remove('allow-copy-mode');
    }
  }, [effectiveAllowCopy]);

  useEffect(() => {
    if (effectiveAllowCopy) return undefined;

    const handleContextMenu = (e) => {
      if (!isEditableElement(e.target)) {
        e.preventDefault();
      }
    };

    const handleKeyDown = (e) => {
      if (isEditableElement(e.target)) return;
      const key = String(e.key || '').toLowerCase();
      if ((e.ctrlKey || e.metaKey) && ['c', 'u', 's', 'p'].includes(key)) {
        e.preventDefault();
      }
    };

    document.addEventListener('contextmenu', handleContextMenu);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('contextmenu', handleContextMenu);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [effectiveAllowCopy]);

  useEffect(() => {
    if (typeof document === 'undefined' || typeof window === 'undefined') {
      return undefined;
    }
    if (effectiveAllowScreenshot) {
      setWindowBlurredForCapture(false);
      return undefined;
    }

    let clearTimer = null;
    const triggerBlur = () => {
      if (clearTimer) clearTimeout(clearTimer);
      setWindowBlurredForCapture(true);
    };
    const scheduleUnblur = () => {
      if (clearTimer) clearTimeout(clearTimer);
      clearTimer = setTimeout(() => {
        setWindowBlurredForCapture(false);
      }, 450);
    };

    const handleVisibility = () => {
      if (document.hidden) {
        triggerBlur();
      } else {
        scheduleUnblur();
      }
    };

    window.addEventListener('blur', triggerBlur);
    window.addEventListener('focus', scheduleUnblur);
    document.addEventListener('visibilitychange', handleVisibility);

    return () => {
      if (clearTimer) clearTimeout(clearTimer);
      window.removeEventListener('blur', triggerBlur);
      window.removeEventListener('focus', scheduleUnblur);
      document.removeEventListener('visibilitychange', handleVisibility);
    };
  }, [effectiveAllowScreenshot]);

  return {
    effectiveAllowCopy,
    effectiveAllowScreenshot,
    windowBlurredForCapture,
    watermarkLabel,
  };
}
