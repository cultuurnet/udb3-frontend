const forceInstantScroll = () => {
  const scrollIntoView = Element.prototype.scrollIntoView;

  Element.prototype.scrollIntoView = function (options) {
    scrollIntoView.call(
      this,
      typeof options === 'object'
        ? { ...options, behavior: 'instant' }
        : options,
    );
  };
};

export const pinInstantScroll = (page) =>
  page.addInitScript(forceInstantScroll);
