
export const isPortalInBody = (dom: Element) => {
  while (dom) {
    if (dom.id === 'root' || dom.classList?.contains('tb-action')) {
      return false;
    }
    dom = dom.parentNode as Element;
  }

  if (process.env.__TEST__) {
    return false;
  }

  if (process.env.NODE_ENV !== 'production') {
    if (!document.querySelector('#root')) {
      throw new Error(`isPortalInBody: can not find element with id 'root'`);
    }
  }

  return true;
};
