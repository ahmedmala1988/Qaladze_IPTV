import type { AppLanguage } from '../types/iptv';

export interface TranslationDict {
  dir: 'rtl' | 'ltr';
  htmlLang: string;
  locale: string;
  languageName: string;
  nativeName: string;
  shortLabel: string;
  // Navigation
  nav: {
    home: string;
    live: string;
    movies: string;
    series: string;
    favorites: string;
    playlists: string;
    settings: string;
    search: string;
    refresh: string;
    language: string;
    selectLanguage: string;
  };
  // Home Hub
  home: {
    liveTitle: string;
    liveSub: string;
    moviesTitle: string;
    moviesSub: string;
    seriesTitle: string;
    seriesSub: string;
    playlistTitle: string;
    playlistSub: string;
    settingsTitle: string;
    settingsSub: string;
    recentMovies: string;
    featuredSeries: string;
    quickKurdish: string;
    viewAll: string;
    allChannels: string;
    seasonsSuffix: string;
    prev: string;
    next: string;
  };
  // Live TV
  live: {
    title: string;
    subtitle: string;
    channelsWord: string;
    channelWord: string;
    addChannelOrM3u: string;
    favorite: string;
    proxy: string;
    proxyOn: string;
    proxyOff: string;
    miniPlayer: string;
    fullscreen: string;
    quality: string;
    qualityAuto: string;
    qualityFull: string;
    quality4k: string;
    qualityHd: string;
    qualitySd: string;
    fullAvailable: string;
    maxAvailable: string;
    fastBadge: string;
    quickStripTitle: string;
    allPlaylists: string;
    allCategories: string;
    allLanguages: string;
    searchPlaceholder: string;
    languageFilter: string;
    sortLabel: string;
    sortNumber: string;
    sortName: string;
    sortCategory: string;
    groupByCategory: string;
    noResults: string;
    clearFilters: string;
    deletePlaylist: string;
    filterTooltip: string;
    addFav: string;
    removeFav: string;
    channelCountShort: string;
    searchFieldAll: string;
    searchFieldName: string;
    searchFieldNumber: string;
    searchFieldCategory: string;
    searchFieldOrigin: string;
    onlyFhd: string;
    onlyFavorites: string;
    enterToPlay: string;
    recentSearchesLabel: string;
    searchTips: string;
    matchBadgeName: string;
    matchBadgeNumber: string;
    matchBadgeCategory: string;
    matchBadgeOrigin: string;
    searchCategories: string;
    channelHistory: string;
    recentlyAdded: string;
    favouriteBtn: string;
    favouritedLabel: string;
    liveBadgeLabel: string;
    moreMenu: string;
    clickAgainFullscreen: string;
  };
  // VOD (Movies & Series)
  vod: {
    moviesTitle: string;
    moviesSubtitle: string;
    moviesCountWord: string;
    searchMoviesPlaceholder: string;
    seriesTitle: string;
    seriesSubtitle: string;
    seriesCountWord: string;
    searchSeriesPlaceholder: string;
    allQualities: string;
    watchNow: string;
    inFavorites: string;
    addToFavorites: string;
    director: string;
    creator: string;
    countryLang: string;
    cast: string;
    seasons: string;
    episodes: string;
    seasonLabel: string;
    episodeLabel: string;
    closePlayer: string;
    close: string;
    allOption: string;
  };
  // Global Search
  searchModal: {
    ariaLabel: string;
    placeholder: string;
    clear: string;
    scopeAll: string;
    scopeLive: string;
    scopeMovies: string;
    scopeSeries: string;
    noResultsPrefix: string;
    noResultsSuffix: string;
    liveSection: string;
    moviesSection: string;
    seriesSection: string;
  };
  // Playlists View
  playlists: {
    title: string;
    subtitle: string;
    exportAll: string;
    exportM3u: string;
    addM3u: string;
    activePlaylists: string;
    liveChannels: string;
    availableMovies: string;
    installedTitle: string;
    builtinPlaylistName: string;
    mergedInBuiltin: string;
    typeBuiltin: string;
    typeUrl: string;
    typeFile: string;
    typeCustom: string;
    delete: string;
    publicPacksTitle: string;
    publicPacksSub: string;
    loadAllPacks: string;
    loaded: string;
    refresh: string;
    refreshing: string;
    loadList: string;
    loading: string;
    noteTitle: string;
    noteBody: string;
    loadError: string;
  };
  // Playlist Modal
  playlistModal: {
    title: string;
    tabUrl: string;
    tabFile: string;
    tabSingle: string;
    listNameLabel: string;
    listNamePlaceholder: string;
    urlLabel: string;
    cancel: string;
    importBtn: string;
    loadingBtn: string;
    dropTitle: string;
    dropSubtitle: string;
    channelNameLabel: string;
    categoryLabel: string;
    streamUrlLabel: string;
    logoUrlLabel: string;
    addBtn: string;
  };
  // Settings View
  settings: {
    title: string;
    subtitle: string;
    resetBtn: string;
    languageSectionTitle: string;
    languageSectionDesc: string;
    defaultQualityTitle: string;
    qualityFullTitle: string;
    qualityFullDesc: string;
    qualityAutoTitle: string;
    qualityAutoDesc: string;
    quality4kTitle: string;
    quality4kDesc: string;
    qualityHdTitle: string;
    qualityHdDesc: string;
    qualitySdTitle: string;
    qualitySdDesc: string;
    behaviorTitle: string;
    fastZapTitle: string;
    fastZapDesc: string;
    autoProxyTitle: string;
    autoProxyDesc: string;
    quickStripTitle: string;
    quickStripDesc: string;
    autoNextTitle: string;
    autoNextDesc: string;
    clock24Title: string;
    clock24Desc: string;
    tvModeTitle: string;
    tvModeDesc: string;
    tvModeOn: string;
    tvModeOff: string;
    tvHintMove: string;
    tvHintSelect: string;
    tvHintChannel: string;
    tvHintBack: string;
    tvChannelList: string;
    tvModeListBtn: string;
    tvPrevPage: string;
    tvNextPage: string;
    tvPageOf: string;
    tvChPrev: string;
    tvChNext: string;
    tvScrollUp: string;
    tvScrollDown: string;
    tvHome: string;
    tvClose: string;
    shortcutsTitle: string;
    shortcutSearch: string;
    shortcutJump: string;
    shortcutSwitch: string;
    shortcutPlayPause: string;
    shortcutFullscreen: string;
    shortcutMute: string;
    shortcutEsc: string;
    dataTitle: string;
    dataDesc: string;
    clearFavorites: string;
    resetPlaylists: string;
    pwaTitle: string;
    pwaDesc: string;
  };
  // Favorites view
  favorites: {
    title: string;
    subtitle: string;
    vodTitle: string;
    emptyTitle: string;
    emptySubtitle: string;
    browseLive: string;
    clearAll: string;
    watch: string;
    copyUrl: string;
    deleteChannel: string;
    searchPlaceholder: string;
  };
  // Footer & toasts
  footer: {
    tagline: string;
    shortcutHint: string;
  };
  toasts: {
    addedFav: string;
    removedFav: string;
    clearedFavs: string;
    playlistRemoved: string;
    playlistsReset: string;
    channelDeleted: string;
    settingsReset: string;
    refreshed: string;
    channelNotFound: string;
    languageChanged: string;
    invalidUrlContent: string;
    fetchFailed: string;
  };
  channelManager: {
    buttonLabel: string;
    title: string;
    subtitle: string;
    tabAll: string;
    tabLocked: string;
    tabHidden: string;
    tabFavorites: string;
    tabEdited: string;
    searchPlaceholder: string;
    allCategories: string;
    moveUp: string;
    moveDown: string;
    moveTop: string;
    moveBottom: string;
    dragHint: string;
    edit: string;
    save: string;
    cancel: string;
    nameLabel: string;
    categoryLabel: string;
    numberLabel: string;
    lock: string;
    unlock: string;
    hide: string;
    unhide: string;
    favorite: string;
    deleteChannel: string;
    resetChannel: string;
    renumberBtn: string;
    resetAllBtn: string;
    confirmReset: string;
    confirmResetYes: string;
    pinSettingsBtn: string;
    pinSettingsTitle: string;
    pinDefaultNote: string;
    pinNewPlaceholder: string;
    pinSaveBtn: string;
    pinSessionUnlocked: string;
    pinLockNow: string;
    pinUnlockSession: string;
    editedBadge: string;
    lockedBadge: string;
    hiddenBadge: string;
    emptyTitle: string;
    emptySubtitle: string;
    customOrderLabel: string;
    toastSaved: string;
    toastLocked: string;
    toastUnlocked: string;
    toastHidden: string;
    toastUnhidden: string;
    toastRenumbered: string;
    toastResetChannel: string;
    toastResetAll: string;
    toastPinUpdated: string;
    toastPinInvalid: string;
    toastSessionLocked: string;
    toastSessionUnlocked: string;
  };
  pin: {
    title: string;
    subtitleWatch: string;
    subtitleUnlock: string;
    subtitleChange: string;
    wrongPin: string;
    clear: string;
    cancel: string;
    unlock: string;
    defaultHint: string;
  };
  pwa: {
    installApp: string;
    installIos: string;
    iosTitle: string;
    iosStep1: string;
    iosStep2: string;
    close: string;
    offlineNotice: string;
  };
}

export const TRANSLATIONS: Record<AppLanguage, TranslationDict> = {
  ckb: {
    dir: 'rtl',
    htmlLang: 'ckb',
    locale: 'ckb-IQ',
    languageName: 'Kurdish',
    nativeName: 'کوردی (سۆرانی)',
    shortLabel: 'کوردی',
    nav: {
      home: 'سەرەکی',
      live: 'ڕاستەوخۆ',
      movies: 'فیلمەکان',
      series: 'زنجیرەکان',
      favorites: 'دڵخوازەکان',
      playlists: 'لیستەکان',
      settings: 'ڕێکخستنەکان',
      search: 'گەڕانی پێشکەوتوو (Ctrl+K)',
      refresh: 'نوێکردنەوەی لیستەکان',
      language: 'زمان',
      selectLanguage: 'هەڵبژاردنی زمان',
    },
    home: {
      liveTitle: 'پەخشی ڕاستەوخۆ',
      liveSub: 'Live TV',
      moviesTitle: 'فیلمەکان',
      moviesSub: 'Movies',
      seriesTitle: 'زنجیرەکان',
      seriesSub: 'Series',
      playlistTitle: 'لیستی پەخش (M3U)',
      playlistSub: 'Playlist & Packs',
      settingsTitle: 'ڕێکخستنەکان',
      settingsSub: 'Settings & Quality',
      recentMovies: 'فیلمە زیادکراوە نوێیەکان',
      featuredSeries: 'زنجیرە هەڵبژێردراوەکان',
      quickKurdish: 'کەناڵە کوردییەکان (خێرا)',
      viewAll: 'بینینی هەمووی',
      allChannels: 'هەموو کەناڵەکان',
      seasonsSuffix: 'وەرز',
      prev: 'پێشتر',
      next: 'دواتر',
    },
    live: {
      title: 'پەخشی ڕاستەوخۆی کەناڵەکان',
      subtitle: 'لیستی کەناڵەکان لە لای ڕاست · پلەیەر لە لای چەپ',
      channelsWord: 'کەناڵ',
      channelWord: 'کەناڵ',
      addChannelOrM3u: 'زیادکردنی کەناڵ / M3U',
      favorite: 'دڵخواز',
      proxy: 'پرۆکسی',
      proxyOn: 'چالاکە',
      proxyOff: 'ناچالاک',
      miniPlayer: 'بچوککردنەوە',
      fullscreen: 'فوول سکرین',
      quality: 'کوالیتی:',
      qualityAuto: 'خۆکار',
      qualityFull: 'فول کوالیتی',
      quality4k: '4K',
      qualityHd: 'HD · 720p',
      qualitySd: 'SD · کەمخەرج',
      fullAvailable: 'فول کوالیتی بەردەستە:',
      maxAvailable: 'بەرزترین کوالیتی:',
      fastBadge: 'خێرا',
      quickStripTitle: 'گۆڕینی خێرای کەناڵە کوردییەکان',
      allPlaylists: 'هەموو لیستەکان',
      allCategories: 'هەموو',
      allLanguages: 'هەموو',
      searchPlaceholder: 'گەڕان بە ناو، ژمارە، وڵات یان پۆل...',
      languageFilter: 'زمان:',
      sortLabel: 'ڕیزکردن:',
      sortNumber: 'بە ژمارە',
      sortName: 'بە ناو',
      sortCategory: 'بە پۆل',
      groupByCategory: 'جیاکردنەوە بەپێی پۆل',
      noResults: 'هیچ کەناڵێک نەدۆزرایەوە',
      clearFilters: 'لابردنی فلتەرەکان',
      deletePlaylist: 'سڕینەوەی ئەم لیستە',
      filterTooltip: 'فلتەر و ڕیزبەندی پێشکەوتوو',
      addFav: 'زیادکردن بۆ دڵخوازەکان',
      removeFav: 'لابردن لە دڵخوازەکان',
      channelCountShort: 'کەناڵ',
      searchFieldAll: 'هەموو',
      searchFieldName: 'ناو',
      searchFieldNumber: 'ژمارە',
      searchFieldCategory: 'پۆل',
      searchFieldOrigin: 'وڵات/زمان',
      onlyFhd: 'تەنها FHD',
      onlyFavorites: 'دڵخوازەکان',
      enterToPlay: 'Enter بۆ پەخش',
      recentSearchesLabel: 'گەڕانی خێرا:',
      searchTips: 'نموونە: ناو، ژمارە (001)، یان زیاتر لە وشەیەک (rudaw fhd)',
      matchBadgeName: 'ناو',
      matchBadgeNumber: 'ژمارە',
      matchBadgeCategory: 'پۆل',
      matchBadgeOrigin: 'زمان/وڵات',
      searchCategories: 'گەڕان لە پۆلەکان...',
      channelHistory: 'مێژووی کەناڵەکان',
      recentlyAdded: 'تازە زیادکراوەکان',
      favouriteBtn: 'دڵخواز',
      favouritedLabel: 'لە دڵخوازەکاندا',
      liveBadgeLabel: 'ڕاستەوخۆ',
      moreMenu: 'بژاردەکان',
      clickAgainFullscreen: 'کلیکی دووەم: فوول سکرین',
    },
    vod: {
      moviesTitle: 'فیلمەکان',
      moviesSubtitle: 'کۆکراوەی فیلمە بەردەستەکان و فیلمە زیادکراوەکانی لیستی M3U',
      moviesCountWord: 'فیلم',
      searchMoviesPlaceholder: 'گەڕان لە فیلمەکان...',
      seriesTitle: 'زنجیرەکان',
      seriesSubtitle: 'زنجیرە هەڵبژێردراوەکان لەگەڵ وەرز و ئەڵقەکان',
      seriesCountWord: 'زنجیرە',
      searchSeriesPlaceholder: 'گەڕان لە زنجیرەکان...',
      allQualities: 'هەموو کوالێتییەکان',
      watchNow: 'تەماشاکردن ئێستا',
      inFavorites: 'لە دڵخوازەکاندایە',
      addToFavorites: 'زیادکردن بۆ دڵخواز',
      director: 'دەرهێنەر:',
      creator: 'دروستکەر:',
      countryLang: 'وڵات و زمان:',
      cast: 'بەشداربووان:',
      seasons: 'وەرزەکان',
      episodes: 'ئەڵقەکان',
      seasonLabel: 'وەرز',
      episodeLabel: 'ئەڵقە',
      closePlayer: 'داخستنی پلەیەر',
      close: 'داخستن',
      allOption: 'هەموو',
    },
    searchModal: {
      ariaLabel: 'گەڕانی گشتی',
      placeholder: 'گەڕان لە کەناڵی ڕاستەوخۆ، فیلم و زنجیرەکاندا...',
      clear: 'پاککردنەوە',
      scopeAll: 'هەموو',
      scopeLive: 'ڕاستەوخۆ',
      scopeMovies: 'فیلمەکان',
      scopeSeries: 'زنجیرەکان',
      noResultsPrefix: 'هیچ ئەنجامێک بۆ «',
      noResultsSuffix: '» نەدۆزرایەوە.',
      liveSection: 'کەناڵە ڕاستەوخۆکان',
      moviesSection: 'فیلمەکان',
      seriesSection: 'زنجیرەکان',
    },
    playlists: {
      title: 'بەڕێوەبردنی لیستەکان (Playlists)',
      subtitle: 'لیستی M3U ی خۆت زیاد بکە، کەناڵ و فیلمەکان بە شێوەی خۆکار جیادەکرێنەوە',
      exportAll: 'داگرتنی هەموو لیستەکان (.m3u)',
      exportM3u: 'داگرتنی M3U',
      addM3u: 'زیادکردنی لیستی M3U / کەناڵ',
      activePlaylists: 'کۆی لیستە چالاکەکان',
      liveChannels: 'کەناڵی ڕاستەوخۆ',
      availableMovies: 'فیلمی بەردەست (VOD)',
      installedTitle: 'لیستە دامەزراوەکان',
      builtinPlaylistName: 'کەناڵە بنەڕەتییەکان (Built-in)',
      mergedInBuiltin: 'لە ناو بنەڕەتیدایە',
      typeBuiltin: 'بنەڕەتی',
      typeUrl: 'لینکی M3U',
      typeFile: 'فایلی ناوخۆیی',
      typeCustom: 'کەناڵی تایبەت',
      delete: 'سڕینەوە',
      publicPacksTitle: 'کۆمەڵە کەناڵە گشتییەکان',
      publicPacksSub: 'کۆمەڵە کەناڵە کراوە و یاساییەکانی جیهان و کوردستان بە یەک کرتە باربکە بۆ ناو کەناڵە بنەڕەتییەکان',
      loadAllPacks: 'هەمووی بخەرە ناو بنەڕەتی',
      loaded: 'بارکراوە',
      refresh: 'نوێکردنەوە',
      refreshing: 'نوێکردنەوە...',
      loadList: 'بارکردنی لیست',
      loading: 'بارکردن...',
      noteTitle: 'تێبینی دەربارەی هاوردەکردنی M3U و CORS',
      noteBody: 'لەکاتی هاوردەکردنی لیستی M3U، لینکی فیلمەکان (.mp4 / .mkv / VOD) بە شێوەی خۆکار دەچنە بەشی فیلمەکان و کەناڵە ڕاستەوخۆکان دەچنە بەشی پەخشی ڕاستەوخۆ. پرۆکسیی خۆکار بۆ کەناڵە داخراوەکان چالاکە.',
      loadError: 'نەتوانرا کۆمەڵە کەناڵەکە باربکرێت.',
    },
    playlistModal: {
      title: 'زیادکردنی کەناڵ یان لیستی M3U',
      tabUrl: 'لینکی M3U',
      tabFile: 'فایلی M3U',
      tabSingle: 'تاکە کەناڵ',
      listNameLabel: 'ناوی لیست (ئارەزوومەندانە)',
      listNamePlaceholder: 'نموونە: کەناڵە کوردییەکان',
      urlLabel: 'ناونیشانی M3U یان M3U8',
      cancel: 'پاشگەزبوونەوە',
      importBtn: 'هێنانی لیست',
      loadingBtn: 'چاوەڕوانبە...',
      dropTitle: 'فایلی M3U یان M3U8 هەڵبژێرە',
      dropSubtitle: 'کەناڵ و فیلمەکان بە شێوەی خۆکار دەدۆزرێنەوە و جیادەکرێنەوە',
      channelNameLabel: 'ناوی کەناڵ',
      categoryLabel: 'پۆل (Category)',
      streamUrlLabel: 'لینکی پەخش (.m3u8 یان .mp4)',
      logoUrlLabel: 'لینکی لۆگۆ (ئارەزوومەندانە)',
      addBtn: 'زیادکردنی کەناڵ',
    },
    settings: {
      title: 'ڕێکخستنەکانی Qaladze_IPTV',
      subtitle: 'کوالیتی بنەڕەتی، خێرایی کردنەوەی کەناڵەکان و زمانی ئەپ کۆنترۆڵ بکە',
      resetBtn: 'گەڕانەوەی ڕێکخستنەکان بۆ بنەڕەتی',
      languageSectionTitle: 'زمانی ئەپ (Language)',
      languageSectionDesc: 'زمانی پێشەکی ئەپەکە هەڵبژێرە لە نێوان کوردی، عەرەبی و ئینگلیزیدا',
      defaultQualityTitle: 'کوالیتی پەخشی بنەڕەتی',
      qualityFullTitle: 'فول کوالیتی (MAX)',
      qualityFullDesc: 'بەرزترین کوالیتی و بیتڕەیتی بەردەست لە هەر کەناڵێکدا',
      qualityAutoTitle: 'خۆکار (Auto)',
      qualityAutoDesc: 'گونجاندنی خۆکار لەگەڵ خێرایی هێڵی ئینتەرنێت',
      quality4kTitle: '4K / Ultra HD',
      quality4kDesc: 'بۆ شاشە گەورەکان و هێڵی زۆر خێرا',
      qualityHdTitle: 'HD · 720p',
      qualityHdDesc: 'هاوسەنگیی باش لە نێوان کوالیتی و خێرایی',
      qualitySdTitle: 'SD · کەمخەرج',
      qualitySdDesc: 'بۆ هێڵی خاو و کەمکردنەوەی بەکارهێنانی داتا',
      behaviorTitle: 'پەخش و کارایی',
      fastZapTitle: 'کردنەوەی زۆر خێرای کەناڵەکان (Fast Zap)',
      fastZapDesc: 'بەفەری کورتتر و داگرتنی پێشوەختەی بەشەکان بۆ کردنەوەی دەستبەجێی کەناڵەکان',
      autoProxyTitle: 'پرۆکسیی خۆکار بۆ کەناڵە CORS',
      autoProxyDesc: 'کاتێک کەناڵێک ڕاستەوخۆ ناکرێتەوە، بە شێوەی خۆکار لە ڕێگەی سێرڤەرەوە دەکرێتەوە',
      quickStripTitle: 'شریتی گۆڕینی خێرا لە ژێر پلەیەر',
      quickStripDesc: 'پیشاندانی کەناڵە خێراکان لە ژێر پلەیەری پەخشی ڕاستەوخۆ بۆ گۆڕینی خێرا',
      autoNextTitle: 'لێدانی خۆکاری ئەڵقەی داهاتوو',
      autoNextDesc: 'لە زنجیرەکاندا پاش تەواوبوونی ئەڵقە بە شێوەی خۆکار بچۆ بۆ ئەڵقەی داهاتوو',
      clock24Title: 'کاتژمێری ٢٤ کاتژمێری',
      clock24Desc: 'پیشاندانی کاتژمێر بە شێوازی ٢٤ کاتژمێری لە سەرەوەی ئەپەکەدا',
      tvModeTitle: 'دۆخی تەلەڤزیۆن و کۆنتڕۆڵ (TV Mode)',
      tvModeDesc: 'شێوازی گەورەتر و گونجاوتر بۆ شاشەی تیڤی لەگەڵ جووڵەی یەک-بە-یەکی کۆنتڕۆڵ (وەک ڕسیڤەر)',
      tvModeOn: 'دۆخی TV: چالاک',
      tvModeOff: 'دۆخی TV',
      tvHintMove: 'جووڵە',
      tvHintSelect: 'هەڵبژاردن',
      tvHintChannel: 'کەناڵ',
      tvHintBack: 'گەڕانەوە',
      tvChannelList: 'لیستی کەناڵەکان',
      tvModeListBtn: 'لیست',
      tvPrevPage: 'پەڕەی پێشوو',
      tvNextPage: 'پەڕەی داهاتوو',
      tvPageOf: 'پەڕە',
      tvChPrev: 'کەناڵی پێشوو',
      tvChNext: 'کەناڵی دواتر',
      tvScrollUp: 'سەرەوە',
      tvScrollDown: 'خوارەوە',
      tvHome: 'سەرەتا',
      tvClose: 'داخستن',
      shortcutsTitle: 'کورتکراوەکانی ڕیمۆتی TV و کیبۆرد',
      shortcutSearch: 'گەڕانی گشتی لە کەناڵ، فیلم و زنجیرەکاندا',
      shortcutJump: 'بازدان بۆ ژمارەی کەناڵ بە ڕیمۆت یان کیبۆرد',
      shortcutSwitch: 'گۆڕینی کەناڵی پێشوو یان داهاتوو',
      shortcutPlayPause: 'دەستپێکردن یان ڕاگرتنی پەخش',
      shortcutFullscreen: 'فوول سکرین / گەڕانەوە بۆ دۆخی ئاسایی',
      shortcutMute: 'بێدەنگکردن / چالاککردنەوەی دەنگ',
      shortcutEsc: 'داخستنی پەنجەرە یان گەڕانەوە بۆ سەرەتا',
      dataTitle: 'بەڕێوەبردنی داتای پاشەکەوتکراو',
      dataDesc: 'هەموو دڵخوازەکان و لیستە زیادکراوەکانت لەسەر ئامێرەکەت بە پارێزراوی پاشەکەوت دەکرێن.',
      clearFavorites: 'پاککردنەوەی دڵخوازەکان',
      resetPlaylists: 'سڕینەوەی لیستە زیادکراوەکان',
      pwaTitle: 'پشتگیری هەموو پلاتفۆرمەکان (PWA)',
      pwaDesc: 'Qaladze_IPTV بۆ سمارت تیڤی، کۆمپیوتەر، تابلێت و مۆبایل ئامادەکراوە و دەکرێت دابمەزرێندرێت.',
    },
    favorites: {
      title: 'کەناڵە دڵخوازەکان',
      subtitle: 'هەموو کەناڵە پاشەکەوتکراوەکانت بۆ گەیشتنی خێرا',
      vodTitle: 'فیلم و زنجیرە دڵخوازەکان',
      emptyTitle: 'هێشتا هیچ کەناڵێکت نەخستووەتە ناو دڵخوازەکان',
      emptySubtitle: 'کرتە لە ئایکۆنی ئەستێرە لەسەر هەر کەناڵێک بکە بۆ ئەوەی لێرەدا پاشەکەوت بکرێت.',
      browseLive: 'گەڕان لە کەناڵە ڕاستەوخۆکان',
      clearAll: 'پاککردنەوەی هەمووی',
      watch: 'تەماشاکردن',
      copyUrl: 'کۆپیکردنی لینکی پەخش',
      deleteChannel: 'سڕینەوەی کەناڵ',
      searchPlaceholder: 'گەڕان لە دڵخوازەکاندا...',
    },
    footer: {
      tagline: 'پلاتفۆرمی پێشکەوتووی پەخشی ڕاستەوخۆ، فیلم و زنجیرە',
      shortcutHint: 'Ctrl+K بۆ گەڕانی گشتی',
    },
    toasts: {
      addedFav: 'زیادکرا بۆ دڵخوازەکان',
      removedFav: 'لە دڵخوازەکان لابرا',
      clearedFavs: 'هەموو دڵخوازەکان پاککرانەوە',
      playlistRemoved: 'لیستەکە سڕایەوە',
      playlistsReset: 'لیستە زیادکراوەکان سڕانەوە',
      channelDeleted: 'کەناڵەکە سڕایەوە',
      settingsReset: 'ڕێکخستنەکان گەڕانەوە بۆ دۆخی بنەڕەتی',
      refreshed: 'داتا و پەیوەندیی کەناڵەکان نوێکرانەوە',
      channelNotFound: 'نەدۆزرایەوە',
      languageChanged: 'زمانەکە گۆڕدرا بۆ کوردی',
      invalidUrlContent: 'ئەم ناونیشانە فایلی دروستی M3U ناگەڕێنێتەوە.',
      fetchFailed: 'نەتوانرا لیستەکە لەو ناونیشانەوە بهێنرێت.',
    },
    channelManager: {
      buttonLabel: 'ڕێکخستنی کەناڵەکان',
      title: 'ڕێکخستنی پێشکەوتووی کەناڵەکان',
      subtitle: 'جوڵاندن، گۆڕینی ناو و پۆل، قفڵکردن بە PIN و شاردنەوەی کەناڵەکان',
      tabAll: 'هەموو',
      tabLocked: 'قفڵکراو',
      tabHidden: 'شاراوە',
      tabFavorites: 'دڵخواز',
      tabEdited: 'دەستکاریکراو',
      searchPlaceholder: 'گەڕان لە کەناڵەکان...',
      allCategories: 'هەموو پۆلەکان',
      moveUp: 'بردنە سەرەوە',
      moveDown: 'بردنە خوارەوە',
      moveTop: 'بردنە یەکەم',
      moveBottom: 'بردنە کۆتایی',
      dragHint: 'دەتوانیت ڕابکێشیت و دایبنێیت (Drag & Drop) یان دوگمەکانی سەرەوە/خوارەوە بەکاربهێنیت',
      edit: 'دەستکاری',
      save: 'پاشەکەوت',
      cancel: 'هەڵوەشاندنەوە',
      nameLabel: 'ناوی کەناڵ',
      categoryLabel: 'پۆل / کاتیگۆری',
      numberLabel: 'ژمارە',
      lock: 'قفڵکردن',
      unlock: 'کردنەوەی قفڵ',
      hide: 'شاردنەوە',
      unhide: 'پیشاندانەوە',
      favorite: 'دڵخواز',
      deleteChannel: 'سڕینەوە',
      resetChannel: 'گەڕاندنەوەی بنەڕەتی',
      renumberBtn: 'ژمارەدانانی ڕێک (١،٢،٣)',
      resetAllBtn: 'ڕیسێتی هەموو گۆڕانکارییەکان',
      confirmReset: 'دڵنیایت لە گەڕاندنەوەی هەموو ناو و ڕیزبەندی و قفڵەکان بۆ بنەڕەتی؟',
      confirmResetYes: 'بەڵێ، ڕیسێتی بکە',
      pinSettingsBtn: 'ڕێکخستنی PIN',
      pinSettingsTitle: 'کۆدی قفڵی خێزان (4 ژمارە)',
      pinDefaultNote: 'کۆدی بنەڕەتی: 0000',
      pinNewPlaceholder: 'کۆدی نوێ (4 ژمارە)',
      pinSaveBtn: 'گۆڕینی PIN',
      pinSessionUnlocked: 'قفڵەکان کراونەتەوە بۆ ئەم دانیشتنە',
      pinLockNow: 'قفڵکردنەوە ئێستا',
      pinUnlockSession: 'کردنەوەی دانیشتن بە PIN',
      editedBadge: 'دەستکاریکراو',
      lockedBadge: 'قفڵکراو',
      hiddenBadge: 'شاراوە',
      emptyTitle: 'هیچ کەناڵێک لەم بەشەدا نییە',
      emptySubtitle: 'فلتەر یان وشەی گەڕانەکە بگۆڕە',
      customOrderLabel: 'ڕیزبەندی تایبەت',
      toastSaved: 'گۆڕانکاریی کەناڵ پاشەکەوت کرا',
      toastLocked: 'کەناڵ قفڵکرا',
      toastUnlocked: 'قفڵی کەناڵ کرایەوە',
      toastHidden: 'کەناڵ شاردرایەوە',
      toastUnhidden: 'کەناڵ پیشاندرایەوە',
      toastRenumbered: 'ژمارەی کەناڵەکان بە ڕێکوپێکی نوێکرانەوە',
      toastResetChannel: 'کەناڵ گەڕایەوە سەر شێوەی بنەڕەتی',
      toastResetAll: 'هەموو ڕێکخستنەکانی کەناڵەکان گەڕانەوە سەر بنەڕەتی',
      toastPinUpdated: 'کۆدی PIN بە سەرکەوتوویی نوێکرایەوە',
      toastPinInvalid: 'تکایە ٤ ژمارە بنووسە',
      toastSessionLocked: 'قفڵی کەناڵەکان چالاک کرایەوە',
      toastSessionUnlocked: 'قفڵی کەناڵەکان بۆ ئەم دانیشتنە کرایەوە',
    },
    pin: {
      title: 'کۆدی قفڵ بنووسە',
      subtitleWatch: 'ئەم کەناڵە قفڵکراوە — بۆ بینین کۆدی PIN بنووسە',
      subtitleUnlock: 'بۆ کردنەوەی قفڵ کۆدی ٤ ژمارەیی PIN بنووسە',
      subtitleChange: 'بۆ گۆڕینی کۆد سەرەتا کۆدی PINـی ئێستا بنووسە',
      wrongPin: 'کۆدی PIN هەڵەیە، تکایە دووبارە هەوڵ بدەرەوە',
      clear: 'سڕینەوە',
      cancel: 'هەڵوەشاندنەوە',
      unlock: 'کردنەوە',
      defaultHint: 'کۆدی بنەڕەتی: 0000',
    },
    pwa: {
      installApp: 'دامەزراندنی ئەپ',
      installIos: 'زیادکردن بۆ شاشە',
      iosTitle: 'دامەزراندن لەسەر ئایفۆن / ئایپاد',
      iosStep1: '١. دوگمەی Share لە خوارەوەی Safari داگرە.',
      iosStep2: '٢. بڕۆ خوارەوە و Add to Home Screen هەڵبژێرە.',
      close: 'داخستن',
      offlineNotice: 'دۆخی بێ ئینتەرنێت — زانیارییە پاشەکەوتکراوەکان بەکاردێن',
    },
  },
  ar: {
    dir: 'rtl',
    htmlLang: 'ar',
    locale: 'ar-IQ',
    languageName: 'Arabic',
    nativeName: 'العربية',
    shortLabel: 'العربية',
    nav: {
      home: 'الرئيسية',
      live: 'بث مباشر',
      movies: 'الأفلام',
      series: 'المسلسلات',
      favorites: 'المفضلة',
      playlists: 'القوائم',
      settings: 'الإعدادات',
      search: 'بحث متقدم (Ctrl+K)',
      refresh: 'تحديث القوائم',
      language: 'اللغة',
      selectLanguage: 'اختر اللغة',
    },
    home: {
      liveTitle: 'البث المباشر',
      liveSub: 'Live TV',
      moviesTitle: 'الأفلام',
      moviesSub: 'Movies',
      seriesTitle: 'المسلسلات',
      seriesSub: 'Series',
      playlistTitle: 'قوائم التشغيل (M3U)',
      playlistSub: 'Playlist & Packs',
      settingsTitle: 'الإعدادات',
      settingsSub: 'Settings & Quality',
      recentMovies: 'الأفلام المضافة حديثاً',
      featuredSeries: 'المسلسلات المختارة',
      quickKurdish: 'القنوات الكردية (سريع)',
      viewAll: 'عرض الكل',
      allChannels: 'جميع القنوات',
      seasonsSuffix: 'مواسم',
      prev: 'السابق',
      next: 'التالي',
    },
    live: {
      title: 'البث المباشر للقنوات',
      subtitle: 'قائمة القنوات على اليمين · المشغل على اليسار',
      channelsWord: 'قناة',
      channelWord: 'قناة',
      addChannelOrM3u: 'إضافة قناة / M3U',
      favorite: 'المفضلة',
      proxy: 'بروكسي',
      proxyOn: 'مفعل',
      proxyOff: 'غير مفعل',
      miniPlayer: 'تصغير',
      fullscreen: 'ملء الشاشة',
      quality: 'الجودة:',
      qualityAuto: 'تلقائي',
      qualityFull: 'جودة كاملة',
      quality4k: '4K',
      qualityHd: 'HD · 720p',
      qualitySd: 'SD · موفر',
      fullAvailable: 'الجودة الكاملة متاحة:',
      maxAvailable: 'أعلى جودة:',
      fastBadge: 'سريع',
      quickStripTitle: 'تبديل سريع للقنوات الكردية',
      allPlaylists: 'جميع القوائم',
      allCategories: 'الكل',
      allLanguages: 'الكل',
      searchPlaceholder: 'ابحث بالاسم، الرقم، البلد أو الفئة...',
      languageFilter: 'اللغة:',
      sortLabel: 'الترتيب:',
      sortNumber: 'حسب الرقم',
      sortName: 'حسب الاسم',
      sortCategory: 'حسب الفئة',
      groupByCategory: 'تصنيف حسب الفئة',
      noResults: 'لم يتم العثور على قنوات',
      clearFilters: 'مسح الفلاتر',
      deletePlaylist: 'حذف هذه القائمة',
      filterTooltip: 'فلترة وترتيب متقدم',
      addFav: 'إضافة إلى المفضلة',
      removeFav: 'إزالة من المفضلة',
      channelCountShort: 'قناة',
      searchFieldAll: 'الكل',
      searchFieldName: 'الاسم',
      searchFieldNumber: 'الرقم',
      searchFieldCategory: 'الفئة',
      searchFieldOrigin: 'البلد/اللغة',
      onlyFhd: 'FHD فقط',
      onlyFavorites: 'المفضلة',
      enterToPlay: 'Enter للتشغيل',
      recentSearchesLabel: 'بحث سريع:',
      searchTips: 'مثال: الاسم، الرقم (001)، أو كلمتين (rudaw fhd)',
      matchBadgeName: 'الاسم',
      matchBadgeNumber: 'الرقم',
      matchBadgeCategory: 'الفئة',
      matchBadgeOrigin: 'اللغة/البلد',
      searchCategories: 'البحث في الفئات...',
      channelHistory: 'سجل القنوات',
      recentlyAdded: 'المضافة حديثاً',
      favouriteBtn: 'المفضلة',
      favouritedLabel: 'في المفضلة',
      liveBadgeLabel: 'مباشر',
      moreMenu: 'الخيارات',
      clickAgainFullscreen: 'انقر مجدداً لملء الشاشة',
    },
    vod: {
      moviesTitle: 'الأفلام',
      moviesSubtitle: 'مجموعة الأفلام المتوفرة والأفلام المضافة من قوائم M3U',
      moviesCountWord: 'فيلم',
      searchMoviesPlaceholder: 'ابحث في الأفلام...',
      seriesTitle: 'المسلسلات',
      seriesSubtitle: 'مسلسلات مختارة مع المواسم والحلقات',
      seriesCountWord: 'مسلسل',
      searchSeriesPlaceholder: 'ابحث في المسلسلات...',
      allQualities: 'جميع الجودات',
      watchNow: 'شاهد الآن',
      inFavorites: 'في المفضلة',
      addToFavorites: 'إضافة للمفضلة',
      director: 'المخرج:',
      creator: 'الصانع:',
      countryLang: 'البلد واللغة:',
      cast: 'الأبطال:',
      seasons: 'المواسم',
      episodes: 'الحلقات',
      seasonLabel: 'موسم',
      episodeLabel: 'حلقة',
      closePlayer: 'إغلاق المشغل',
      close: 'إغلاق',
      allOption: 'الكل',
    },
    searchModal: {
      ariaLabel: 'بحث شامل',
      placeholder: 'ابحث في القنوات المباشرة، الأفلام والمسلسلات...',
      clear: 'مسح',
      scopeAll: 'الكل',
      scopeLive: 'مباشر',
      scopeMovies: 'الأفلام',
      scopeSeries: 'المسلسلات',
      noResultsPrefix: 'لا توجد نتائج لـ «',
      noResultsSuffix: '».',
      liveSection: 'القنوات المباشرة',
      moviesSection: 'الأفلام',
      seriesSection: 'المسلسلات',
    },
    playlists: {
      title: 'إدارة القوائم (Playlists)',
      subtitle: 'أضف قائمة M3U الخاصة بك ليتم فصل القنوات والأفلام تلقائياً',
      exportAll: 'تحميل جميع القوائم (.m3u)',
      exportM3u: 'تحميل M3U',
      addM3u: 'إضافة قائمة M3U / قناة',
      activePlaylists: 'إجمالي القوائم النشطة',
      liveChannels: 'القنوات المباشرة',
      availableMovies: 'الأفلام المتاحة (VOD)',
      installedTitle: 'القوائم المثبتة',
      builtinPlaylistName: 'القنوات الافتراضية (Built-in)',
      mergedInBuiltin: 'ضمن الافتراضية',
      typeBuiltin: 'افتراضية',
      typeUrl: 'رابط M3U',
      typeFile: 'ملف محلي',
      typeCustom: 'قناة خاصة',
      delete: 'حذف',
      publicPacksTitle: 'حزم القنوات العامة',
      publicPacksSub: 'قم بتحميل باقات القنوات المفتوحة والقانونية بنقرة واحدة إلى القنوات الافتراضية',
      loadAllPacks: 'تحميل الكل للافتراضية',
      loaded: 'تم التحميل',
      refresh: 'تحديث',
      refreshing: 'جاري التحديث...',
      loadList: 'تحميل القائمة',
      loading: 'جاري التحميل...',
      noteTitle: 'ملاحظة حول استيراد M3U و CORS',
      noteBody: 'عند استيراد قائمة M3U، تنتقل روابط الأفلام (.mp4 / .mkv / VOD) تلقائياً إلى قسم الأفلام والقنوات المباشرة إلى قسم البث المباشر.',
      loadError: 'تعذر تحميل حزمة القنوات.',
    },
    playlistModal: {
      title: 'إضافة قناة أو قائمة M3U',
      tabUrl: 'رابط M3U',
      tabFile: 'ملف M3U',
      tabSingle: 'قناة واحدة',
      listNameLabel: 'اسم القائمة (اختياري)',
      listNamePlaceholder: 'مثال: القنوات الكردية',
      urlLabel: 'رابط M3U أو M3U8',
      cancel: 'إلغاء',
      importBtn: 'استيراد القائمة',
      loadingBtn: 'يرجى الانتظار...',
      dropTitle: 'اختر ملف M3U أو M3U8',
      dropSubtitle: 'سيتم اكتشاف القنوات والأفلام وفصلها تلقائياً',
      channelNameLabel: 'اسم القناة',
      categoryLabel: 'الفئة',
      streamUrlLabel: 'رابط البث (.m3u8 أو .mp4)',
      logoUrlLabel: 'رابط الشعار (اختياري)',
      addBtn: 'إضافة القناة',
    },
    settings: {
      title: 'إعدادات Qaladze_IPTV',
      subtitle: 'تحكم بالجودة الافتراضية، سرعة فتح القنوات ولغة التطبيق',
      resetBtn: 'إعادة الإعدادات للافتراضية',
      languageSectionTitle: 'لغة التطبيق (Language)',
      languageSectionDesc: 'اختر لغة واجهة التطبيق بين الكردية، العربية والإنجليزية',
      defaultQualityTitle: 'جودة البث الافتراضية',
      qualityFullTitle: 'جودة كاملة (MAX)',
      qualityFullDesc: 'أعلى دقة ومعدل بت متاح في كل قناة',
      qualityAutoTitle: 'تلقائي (Auto)',
      qualityAutoDesc: 'تكيف تلقائي مع سرعة الإنترنت لديك',
      quality4kTitle: '4K / Ultra HD',
      quality4kDesc: 'للشاشات الكبيرة والإنترنت السريع جداً',
      qualityHdTitle: 'HD · 720p',
      qualityHdDesc: 'توازن ممتاز بين الجودة والسرعة',
      qualitySdTitle: 'SD · موفر',
      qualitySdDesc: 'للإنترنت البطيء وتقليل استهلاك البيانات',
      behaviorTitle: 'التشغيل والأداء',
      fastZapTitle: 'التشغيل السريع للقنوات (Fast Zap)',
      fastZapDesc: 'تخزين مؤقت أقصر وتحميل مسبق لفتح فوري للقنوات',
      autoProxyTitle: 'بروكسي تلقائي لقنوات CORS',
      autoProxyDesc: 'عند تعذر فتح قناة مباشرة، يتم تشغيلها تلقائياً عبر الخادم',
      quickStripTitle: 'شريط التبديل السريع أسفل المشغل',
      quickStripDesc: 'عرض القنوات السريعة أسفل مشغل البث المباشر للتنقل السريع',
      autoNextTitle: 'تشغيل الحلقة التالية تلقائياً',
      autoNextDesc: 'الانتقال تلقائياً إلى الحلقة التالية في المسلسلات',
      clock24Title: 'تنسيق ٢٤ ساعة',
      clock24Desc: 'عرض الساعة بتنسيق ٢٤ ساعة في أعلى التطبيق',
      tvModeTitle: 'وضع التلفاز والريموت (TV Mode)',
      tvModeDesc: 'واجهة أكبر ومناسبة لشاشات التلفاز مع تنقل خطوة بخطوة بالريموت مثل الريسيفر',
      tvModeOn: 'وضع TV: مفعّل',
      tvModeOff: 'وضع TV',
      tvHintMove: 'تنقل',
      tvHintSelect: 'اختيار',
      tvHintChannel: 'القناة',
      tvHintBack: 'رجوع',
      tvChannelList: 'قائمة القنوات',
      tvModeListBtn: 'القائمة',
      tvPrevPage: 'الصفحة السابقة',
      tvNextPage: 'الصفحة التالية',
      tvPageOf: 'صفحة',
      tvChPrev: 'القناة السابقة',
      tvChNext: 'القناة التالية',
      tvScrollUp: 'للأعلى',
      tvScrollDown: 'للأسفل',
      tvHome: 'الرئيسية',
      tvClose: 'إغلاق',
      shortcutsTitle: 'اختصارات ريموت TV ولوحة المفاتيح',
      shortcutSearch: 'بحث شامل في القنوات والأفلام والمسلسلات',
      shortcutJump: 'الانتقال المباشر لرقم القناة',
      shortcutSwitch: 'التبديل للقناة السابقة أو التالية',
      shortcutPlayPause: 'تشغيل أو إيقاف البث مؤقتاً',
      shortcutFullscreen: 'ملء الشاشة / العودة للوضع العادي',
      shortcutMute: 'كتم / تشغيل الصوت',
      shortcutEsc: 'إغلاق النافذة أو العودة للرئيسية',
      dataTitle: 'إدارة البيانات المحفوظة',
      dataDesc: 'جميع المفضلة والقوائم المضافة محفوظة محلياً على جهازك.',
      clearFavorites: 'مسح المفضلة',
      resetPlaylists: 'حذف القوائم المضافة',
      pwaTitle: 'دعم جميع المنصات (PWA)',
      pwaDesc: 'تطبيق Qaladze_IPTV جاهز للتلفاز الذكي، الكمبيوتر، الجهاز اللوحي والهاتف.',
    },
    favorites: {
      title: 'القنوات المفضلة',
      subtitle: 'جميع القنوات المحفوظة للوصول السريع',
      vodTitle: 'الأفلام والمسلسلات المفضلة',
      emptyTitle: 'لم تضف أي قناة إلى المفضلة بعد',
      emptySubtitle: 'اضغط على أيقونة النجمة بجانب أي قناة لحفظها هنا.',
      browseLive: 'تصفح القنوات المباشرة',
      clearAll: 'مسح الكل',
      watch: 'مشاهدة',
      copyUrl: 'نسخ رابط البث',
      deleteChannel: 'حذف القناة',
      searchPlaceholder: 'ابحث في المفضلة...',
    },
    footer: {
      tagline: 'منصة متقدمة للبث المباشر والأفلام والمسلسلات',
      shortcutHint: 'Ctrl+K للبحث الشامل',
    },
    toasts: {
      addedFav: 'تمت الإضافة إلى المفضلة',
      removedFav: 'تمت الإزالة من المفضلة',
      clearedFavs: 'تم مسح جميع المفضلة',
      playlistRemoved: 'تم حذف القائمة',
      playlistsReset: 'تم حذف القوائم المضافة',
      channelDeleted: 'تم حذف القناة',
      settingsReset: 'تمت إعادة الإعدادات للوضع الافتراضي',
      refreshed: 'تم تحديث البيانات والقنوات',
      channelNotFound: 'غير موجودة',
      languageChanged: 'تم تغيير اللغة إلى العربية',
      invalidUrlContent: 'هذا الرابط لا يعيد ملف M3U صالحاً.',
      fetchFailed: 'تعذر جلب القائمة من هذا الرابط.',
    },
    channelManager: {
      buttonLabel: 'تنظيم القنوات',
      title: 'إدارة وتنظيم القنوات المتقدمة',
      subtitle: 'نقل، تعديل الاسم والفئة، القفل برمز PIN، وإخفاء القنوات',
      tabAll: 'الكل',
      tabLocked: 'مقفلة',
      tabHidden: 'مخفية',
      tabFavorites: 'المفضلة',
      tabEdited: 'معدّلة',
      searchPlaceholder: 'ابحث في القنوات...',
      allCategories: 'كل الفئات',
      moveUp: 'تحريك للأعلى',
      moveDown: 'تحريك للأسفل',
      moveTop: 'نقل للبداية',
      moveBottom: 'نقل للنهاية',
      dragHint: 'يمكنك السحب والإفلات (Drag & Drop) أو استخدام أزرار الأعلى/الأسفل',
      edit: 'تعديل',
      save: 'حفظ',
      cancel: 'إلغاء',
      nameLabel: 'اسم القناة',
      categoryLabel: 'الفئة',
      numberLabel: 'الرقم',
      lock: 'قفل',
      unlock: 'فتح القفل',
      hide: 'إخفاء',
      unhide: 'إظهار',
      favorite: 'المفضلة',
      deleteChannel: 'حذف',
      resetChannel: 'استعادة الافتراضي',
      renumberBtn: 'إعادة الترقيم (1،2،3)',
      resetAllBtn: 'إعادة تعيين الكل',
      confirmReset: 'هل أنت متأكد من استعادة جميع الأسماء والترتيب والأقفال للوضع الافتراضي؟',
      confirmResetYes: 'نعم، استعادة الكل',
      pinSettingsBtn: 'إعدادات PIN',
      pinSettingsTitle: 'رمز قفل الرقابة الأبوية (4 أرقام)',
      pinDefaultNote: 'الرمز الافتراضي: 0000',
      pinNewPlaceholder: 'رمز جديد (4 أرقام)',
      pinSaveBtn: 'حفظ الرمز',
      pinSessionUnlocked: 'الأقفال مفتوحة لهذه الجلسة',
      pinLockNow: 'إعادة القفل الآن',
      pinUnlockSession: 'فتح الجلسة بـ PIN',
      editedBadge: 'معدّلة',
      lockedBadge: 'مقفلة',
      hiddenBadge: 'مخفية',
      emptyTitle: 'لا توجد قنوات في هذا القسم',
      emptySubtitle: 'غيّر الفلتر أو كلمة البحث',
      customOrderLabel: 'الترتيب المخصص',
      toastSaved: 'تم حفظ تعديلات القناة',
      toastLocked: 'تم قفل القناة',
      toastUnlocked: 'تم فتح قفل القناة',
      toastHidden: 'تم إخفاء القناة',
      toastUnhidden: 'تم إظهار القناة',
      toastRenumbered: 'تمت إعادة ترقيم القنوات بنجاح',
      toastResetChannel: 'تمت استعادة القناة للوضع الافتراضي',
      toastResetAll: 'تمت استعادة جميع إعدادات القنوات',
      toastPinUpdated: 'تم تحديث رمز PIN بنجاح',
      toastPinInvalid: 'يرجى إدخال 4 أرقام',
      toastSessionLocked: 'تم تفعيل قفل القنوات',
      toastSessionUnlocked: 'تم فتح القنوات لهذه الجلسة',
    },
    pin: {
      title: 'أدخل رمز PIN',
      subtitleWatch: 'هذه القناة مقفلة — أدخل الرمز للمشاهدة',
      subtitleUnlock: 'أدخل رمز PIN المكوّن من 4 أرقام لفتح القفل',
      subtitleChange: 'أدخل رمز PIN الحالي لتغييره',
      wrongPin: 'رمز PIN غير صحيح، حاول مرة أخرى',
      clear: 'مسح',
      cancel: 'إلغاء',
      unlock: 'فتح',
      defaultHint: 'الرمز الافتراضي: 0000',
    },
    pwa: {
      installApp: 'تثبيت التطبيق',
      installIos: 'تثبيت على iOS',
      iosTitle: 'التثبيت على iPhone / iPad',
      iosStep1: '1. اضغط على زر المشاركة (Share) في شريط Safari.',
      iosStep2: '2. مرر للأسفل واختر إضافة إلى الشاشة الرئيسية (Add to Home Screen).',
      close: 'إغلاق',
      offlineNotice: 'وضع عدم الاتصال — يتم استخدام البيانات المخزنة',
    },
  },
  en: {
    dir: 'ltr',
    htmlLang: 'en',
    locale: 'en-US',
    languageName: 'English',
    nativeName: 'English',
    shortLabel: 'English',
    nav: {
      home: 'Home',
      live: 'Live TV',
      movies: 'Movies',
      series: 'Series',
      favorites: 'Favorites',
      playlists: 'Playlists',
      settings: 'Settings',
      search: 'Global Search (Ctrl+K)',
      refresh: 'Refresh playlists',
      language: 'Language',
      selectLanguage: 'Select Language',
    },
    home: {
      liveTitle: 'Live TV',
      liveSub: 'Channels',
      moviesTitle: 'Movies',
      moviesSub: 'VOD Cinema',
      seriesTitle: 'Series',
      seriesSub: 'Shows',
      playlistTitle: 'Playlists (M3U)',
      playlistSub: 'Import & Packs',
      settingsTitle: 'Settings',
      settingsSub: 'Quality & App',
      recentMovies: 'Recently Added Movies',
      featuredSeries: 'Featured Series',
      quickKurdish: 'Kurdish Channels (Quick)',
      viewAll: 'View All',
      allChannels: 'All Channels',
      seasonsSuffix: 'Seasons',
      prev: 'Previous',
      next: 'Next',
    },
    live: {
      title: 'Live TV Channels',
      subtitle: 'Browse categories and watch in real time',
      channelsWord: 'channels',
      channelWord: 'Channel',
      addChannelOrM3u: 'Add Channel / M3U',
      favorite: 'Favorite',
      proxy: 'Proxy',
      proxyOn: 'ON',
      proxyOff: 'OFF',
      miniPlayer: 'Mini Player',
      fullscreen: 'Fullscreen',
      quality: 'Quality:',
      qualityAuto: 'Auto',
      qualityFull: 'Full Quality',
      quality4k: '4K',
      qualityHd: 'HD · 720p',
      qualitySd: 'SD · Low Data',
      fullAvailable: 'Full Quality available:',
      maxAvailable: 'Max available:',
      fastBadge: 'Fast',
      quickStripTitle: 'Quick Kurdish Channels',
      allPlaylists: 'All Playlists',
      allCategories: 'All',
      allLanguages: 'All',
      searchPlaceholder: 'Search name, number, country, category...',
      languageFilter: 'Lang:',
      sortLabel: 'Sort:',
      sortNumber: 'By Number',
      sortName: 'By Name',
      sortCategory: 'By Category',
      groupByCategory: 'Group by Category',
      noResults: 'No channels found',
      clearFilters: 'Clear Filters',
      deletePlaylist: 'Delete this playlist',
      filterTooltip: 'Advanced filter & sorting',
      addFav: 'Add to favorites',
      removeFav: 'Remove from favorites',
      channelCountShort: 'ch',
      searchFieldAll: 'All',
      searchFieldName: 'Name',
      searchFieldNumber: 'Number',
      searchFieldCategory: 'Category',
      searchFieldOrigin: 'Origin',
      onlyFhd: 'FHD Only',
      onlyFavorites: 'Favorites',
      enterToPlay: 'Enter to play',
      recentSearchesLabel: 'Quick:',
      searchTips: 'Try name, number (001), or multiple words (e.g. rudaw fhd)',
      matchBadgeName: 'Name',
      matchBadgeNumber: 'No.',
      matchBadgeCategory: 'Cat',
      matchBadgeOrigin: 'Lang/Region',
      searchCategories: 'Search in Categories',
      channelHistory: 'CHANNEL HISTORY',
      recentlyAdded: 'RECENTLY ADDED',
      favouriteBtn: 'Favourite',
      favouritedLabel: 'Favourited',
      liveBadgeLabel: 'LIVE',
      moreMenu: 'More',
      clickAgainFullscreen: 'Select again for fullscreen',
    },
    vod: {
      moviesTitle: 'Movies',
      moviesSubtitle: 'Curated VOD catalog & auto-detected M3U movies',
      moviesCountWord: 'movies',
      searchMoviesPlaceholder: 'Search movies...',
      seriesTitle: 'Series',
      seriesSubtitle: 'Featured shows with seasons & episodes',
      seriesCountWord: 'series',
      searchSeriesPlaceholder: 'Search series...',
      allQualities: 'All Qualities',
      watchNow: 'Watch Now',
      inFavorites: 'In Favorites',
      addToFavorites: 'Add to Favorites',
      director: 'Director:',
      creator: 'Creator:',
      countryLang: 'Country & Language:',
      cast: 'Cast:',
      seasons: 'Seasons',
      episodes: 'Episodes',
      seasonLabel: 'Season',
      episodeLabel: 'Ep',
      closePlayer: 'Close Player',
      close: 'Close',
      allOption: 'All',
    },
    searchModal: {
      ariaLabel: 'Global search',
      placeholder: 'Search live channels, movies, and series...',
      clear: 'Clear',
      scopeAll: 'All',
      scopeLive: 'Live TV',
      scopeMovies: 'Movies',
      scopeSeries: 'Series',
      noResultsPrefix: 'No results found for “',
      noResultsSuffix: '”.',
      liveSection: 'Live Channels',
      moviesSection: 'Movies',
      seriesSection: 'Series',
    },
    playlists: {
      title: 'Playlists Manager',
      subtitle: 'Import M3U URLs or files — channels and movies are sorted automatically',
      exportAll: 'Export All (.m3u)',
      exportM3u: 'Export M3U',
      addM3u: 'Add M3U / Channel',
      activePlaylists: 'Active Playlists',
      liveChannels: 'Live Channels',
      availableMovies: 'Available Movies (VOD)',
      installedTitle: 'Installed Playlists',
      builtinPlaylistName: 'Built-in Channels',
      mergedInBuiltin: 'In Built-in',
      typeBuiltin: 'Built-in',
      typeUrl: 'M3U URL',
      typeFile: 'Local File',
      typeCustom: 'Custom',
      delete: 'Delete',
      publicPacksTitle: 'Public IPTV Packs',
      publicPacksSub: 'Load open, legal regional and international channel packs directly into Built-in channels',
      loadAllPacks: 'Load All to Built-in',
      loaded: 'Loaded',
      refresh: 'Refresh',
      refreshing: 'Refreshing...',
      loadList: 'Load Pack',
      loading: 'Loading...',
      noteTitle: 'Note about M3U import & CORS',
      noteBody: 'When importing an M3U playlist, movie links (.mp4 / .mkv / VOD) are automatically sent to Movies while live streams go to Live TV. Auto proxy fallback handles CORS-restricted channels.',
      loadError: 'Could not load this channel pack.',
    },
    playlistModal: {
      title: 'Add Channel or M3U Playlist',
      tabUrl: 'M3U URL',
      tabFile: 'M3U File',
      tabSingle: 'Single Channel',
      listNameLabel: 'Playlist Name (optional)',
      listNamePlaceholder: 'e.g., Kurdish Channels',
      urlLabel: 'M3U or M3U8 URL',
      cancel: 'Cancel',
      importBtn: 'Import Playlist',
      loadingBtn: 'Loading...',
      dropTitle: 'Select an M3U or M3U8 file',
      dropSubtitle: 'Channels and movies are detected and separated automatically',
      channelNameLabel: 'Channel Name',
      categoryLabel: 'Category',
      streamUrlLabel: 'Stream URL (.m3u8 or .mp4)',
      logoUrlLabel: 'Logo URL (optional)',
      addBtn: 'Add Channel',
    },
    settings: {
      title: 'Qaladze_IPTV Settings',
      subtitle: 'Control default quality, fast channel switching, and app language',
      resetBtn: 'Reset to Defaults',
      languageSectionTitle: 'App Language',
      languageSectionDesc: 'Choose the interface language between Kurdish, Arabic, and English',
      defaultQualityTitle: 'Default Stream Quality',
      qualityFullTitle: 'Full Quality (MAX)',
      qualityFullDesc: 'Locks to the highest available resolution and bitrate',
      qualityAutoTitle: 'Auto',
      qualityAutoDesc: 'Adapts automatically to your internet speed',
      quality4kTitle: '4K / Ultra HD',
      quality4kDesc: 'For big screens and very fast connections',
      qualityHdTitle: 'HD · 720p',
      qualityHdDesc: 'Great balance between quality and speed',
      qualitySdTitle: 'SD · Low Data',
      qualitySdDesc: 'Best for slower networks and lower data use',
      behaviorTitle: 'Playback & Performance',
      fastZapTitle: 'Ultra-Fast Channel Switching (Fast Zap)',
      fastZapDesc: 'Shorter buffer and segment prefetch for instant channel opening',
      autoProxyTitle: 'Automatic CORS Proxy Fallback',
      autoProxyDesc: 'Automatically routes blocked streams through the server proxy',
      quickStripTitle: 'Quick-Switch Strip Under Player',
      quickStripDesc: 'Show quick Kurdish channels below the live player',
      autoNextTitle: 'Auto-Play Next Episode',
      autoNextDesc: 'Automatically continue to the next episode in series',
      clock24Title: '24-Hour Clock',
      clock24Desc: 'Display the header clock in 24-hour format',
      tvModeTitle: 'Smart TV & Remote Mode',
      tvModeDesc: 'Larger 10-foot TV layout with step-by-step D-pad selection like a satellite receiver',
      tvModeOn: 'TV Mode: ON',
      tvModeOff: 'TV Mode',
      tvHintMove: 'Move',
      tvHintSelect: 'Select',
      tvHintChannel: 'Channel',
      tvHintBack: 'Back',
      tvChannelList: 'Channel List',
      tvModeListBtn: 'List',
      tvPrevPage: 'Prev Page',
      tvNextPage: 'Next Page',
      tvPageOf: 'Page',
      tvChPrev: 'CH-',
      tvChNext: 'CH+',
      tvScrollUp: 'Scroll Up',
      tvScrollDown: 'Scroll Down',
      tvHome: 'Home',
      tvClose: 'Close',
      shortcutsTitle: 'TV Remote & Keyboard Shortcuts',
      shortcutSearch: 'Global search for channels, movies, and series',
      shortcutJump: 'Direct jump to channel number',
      shortcutSwitch: 'Previous / next channel',
      shortcutPlayPause: 'Play or pause stream',
      shortcutFullscreen: 'Toggle fullscreen mode',
      shortcutMute: 'Mute / unmute audio',
      shortcutEsc: 'Close modal or return home',
      dataTitle: 'Saved Data Management',
      dataDesc: 'All favorites and imported playlists are safely stored on your device.',
      clearFavorites: 'Clear Favorites',
      resetPlaylists: 'Remove Custom Playlists',
      pwaTitle: 'Multi-Platform Support (PWA)',
      pwaDesc: 'Qaladze_IPTV works across Smart TVs, desktops, tablets, and phones and can be installed as an app.',
    },
    favorites: {
      title: 'Favorite Channels',
      subtitle: 'All your saved channels for instant access',
      vodTitle: 'Favorite Movies & Series',
      emptyTitle: 'No favorite channels saved yet',
      emptySubtitle: 'Tap the star icon on any channel to save it here.',
      browseLive: 'Browse Live TV',
      clearAll: 'Clear All',
      watch: 'Watch',
      copyUrl: 'Copy stream URL',
      deleteChannel: 'Delete channel',
      searchPlaceholder: 'Search favorites...',
    },
    footer: {
      tagline: 'Advanced Live TV, Movies & Series Platform',
      shortcutHint: 'Ctrl+K for global search',
    },
    toasts: {
      addedFav: 'added to favorites',
      removedFav: 'removed from favorites',
      clearedFavs: 'All favorites cleared',
      playlistRemoved: 'Playlist removed',
      playlistsReset: 'Custom playlists removed',
      channelDeleted: 'Channel deleted',
      settingsReset: 'Settings reset to defaults',
      refreshed: 'Data and channels refreshed',
      channelNotFound: 'not found',
      languageChanged: 'Language switched to English',
      invalidUrlContent: 'This URL does not return a valid M3U playlist.',
      fetchFailed: 'Could not fetch playlist from this URL.',
    },
    channelManager: {
      buttonLabel: 'Manage Channels',
      title: 'Advanced Channel Manager',
      subtitle: 'Move, rename, recategorize, PIN lock, and hide channels',
      tabAll: 'All',
      tabLocked: 'Locked',
      tabHidden: 'Hidden',
      tabFavorites: 'Favorites',
      tabEdited: 'Edited',
      searchPlaceholder: 'Search channels...',
      allCategories: 'All categories',
      moveUp: 'Move up',
      moveDown: 'Move down',
      moveTop: 'Move to top',
      moveBottom: 'Move to bottom',
      dragHint: 'Drag and drop rows to reorder, or use the move buttons',
      edit: 'Edit',
      save: 'Save',
      cancel: 'Cancel',
      nameLabel: 'Channel name',
      categoryLabel: 'Category',
      numberLabel: 'Number',
      lock: 'Lock',
      unlock: 'Unlock',
      hide: 'Hide',
      unhide: 'Unhide',
      favorite: 'Favorite',
      deleteChannel: 'Delete',
      resetChannel: 'Restore default',
      renumberBtn: 'Renumber (1, 2, 3)',
      resetAllBtn: 'Reset all changes',
      confirmReset: 'Restore all channel names, order, hidden flags, and locks to default?',
      confirmResetYes: 'Yes, reset all',
      pinSettingsBtn: 'PIN Settings',
      pinSettingsTitle: 'Parental Lock PIN (4 digits)',
      pinDefaultNote: 'Default PIN: 0000',
      pinNewPlaceholder: 'New 4-digit PIN',
      pinSaveBtn: 'Update PIN',
      pinSessionUnlocked: 'Locked channels unlocked for this session',
      pinLockNow: 'Lock now',
      pinUnlockSession: 'Unlock session',
      editedBadge: 'Edited',
      lockedBadge: 'Locked',
      hiddenBadge: 'Hidden',
      emptyTitle: 'No channels in this section',
      emptySubtitle: 'Try a different tab or search filter',
      customOrderLabel: 'Custom order',
      toastSaved: 'Channel changes saved',
      toastLocked: 'Channel locked',
      toastUnlocked: 'Channel unlocked',
      toastHidden: 'Channel hidden',
      toastUnhidden: 'Channel unhidden',
      toastRenumbered: 'Channels renumbered sequentially',
      toastResetChannel: 'Channel restored to default',
      toastResetAll: 'All channel customizations reset',
      toastPinUpdated: 'PIN updated successfully',
      toastPinInvalid: 'Please enter exactly 4 digits',
      toastSessionLocked: 'Parental lock re-engaged',
      toastSessionUnlocked: 'Session unlocked',
    },
    pin: {
      title: 'Enter PIN Code',
      subtitleWatch: 'This channel is locked — enter PIN to watch',
      subtitleUnlock: 'Enter your 4-digit PIN to unlock',
      subtitleChange: 'Enter current PIN before changing it',
      wrongPin: 'Incorrect PIN, please try again',
      clear: 'Clear',
      cancel: 'Cancel',
      unlock: 'Unlock',
      defaultHint: 'Default PIN: 0000',
    },
    pwa: {
      installApp: 'Install App',
      installIos: 'Install on iOS',
      iosTitle: 'Install on iPhone / iPad',
      iosStep1: '1. Tap the Share button in the Safari toolbar.',
      iosStep2: '2. Scroll down and tap Add to Home Screen.',
      close: 'Close',
      offlineNotice: 'Offline Mode — Cached data is being used',
    },
  },
};

const CATEGORY_MAP: Record<string, Record<AppLanguage, string>> = {
  'هەموو': { ckb: 'هەموو', ar: 'الكل', en: 'All' },
  'دڵخوازەکان': { ckb: 'دڵخوازەکان', ar: 'المفضلة', en: 'Favorites' },
  'هەواڵ': { ckb: 'هەواڵ', ar: 'الأخبار', en: 'News' },
  'وەرزش': { ckb: 'وەرزش', ar: 'الرياضة', en: 'Sports' },
  'منداڵان': { ckb: 'منداڵان', ar: 'الأطفال', en: 'Kids' },
  'فیلم و سینەما': { ckb: 'فیلم و سینەما', ar: 'الأفلام والسينما', en: 'Movies & Cinema' },
  'کوردی': { ckb: 'کوردی', ar: 'كردي', en: 'Kurdish' },
  'موزیک': { ckb: 'موزیک', ar: 'الموسيقى', en: 'Music' },
  'بەڵگەنامەیی': { ckb: 'بەڵگەنامەیی', ar: 'وثائقي', en: 'Documentary' },
  'گشتی': { ckb: 'گشتی', ar: 'عام', en: 'General' },
};

const CHANNEL_LANG_MAP: Record<string, Record<AppLanguage, string>> = {
  'هەموو': { ckb: 'هەموو', ar: 'الكل', en: 'All' },
  'کوردی': { ckb: 'کوردی', ar: 'كردي', en: 'Kurdish' },
  'عەرەبی': { ckb: 'عەرەبی', ar: 'عربي', en: 'Arabic' },
  'ئینگلیزی': { ckb: 'ئینگلیزی', ar: 'إنجليزي', en: 'English' },
  'تورکی': { ckb: 'تورکی', ar: 'تركي', en: 'Turkish' },
  'فارسی': { ckb: 'فارسی', ar: 'فارسي', en: 'Persian' },
  'فەرەنسی': { ckb: 'فەرەنسی', ar: 'فرنسي', en: 'French' },
  'ئەڵمانی': { ckb: 'ئەڵمانی', ar: 'ألماني', en: 'German' },
};

export function translateCategory(raw: string, lang: AppLanguage): string {
  return CATEGORY_MAP[raw]?.[lang] ?? raw;
}

export function translateChannelLang(raw: string, lang: AppLanguage): string {
  return CHANNEL_LANG_MAP[raw]?.[lang] ?? raw;
}

export function getDict(lang: AppLanguage): TranslationDict {
  return TRANSLATIONS[lang] ?? TRANSLATIONS.ckb;
}
