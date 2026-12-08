export type Locale = "vi" | "en";

export const LOCALE_COOKIE = "ielts_locale";
export const DEFAULT_LOCALE: Locale = "vi";

export function parseLocale(value: string | null | undefined): Locale {
  return value === "en" ? "en" : "vi";
}

export interface Dictionary {
  common: {
    appTagline: string;
    signIn: string;
    signOut: string;
    register: string;
    getStarted: string;
    save: string;
    saved: string;
    cancel: string;
    delete: string;
    edit: string;
    loading: string;
    back: string;
    language: string;
    vietnamese: string;
    english: string;
  };
  nav: {
    dashboard: string;
    importHub: string;
    vocabVault: string;
    srsReview: string;
    profile: string;
  };
  landing: {
    badge: string;
    heroTitlePrefix: string;
    heroTitleHighlight: string;
    heroTitleSuffix: string;
    heroSubtitle: string;
    ctaStart: string;
    ctaDemo: string;
    features: Array<{ title: string; desc: string }>;
  };
  auth: {
    welcomeBack: string;
    loginSubtitle: string;
    email: string;
    password: string;
    invalidCreds: string;
    signInFailed: string;
    demoBoxTitle: string;
    autoFill: string;
    noAccount: string;
    createOne: string;
    createAccountTitle: string;
    createAccountSubtitle: string;
    fullName: string;
    passwordHint: string;
    createAccountBtn: string;
    haveAccount: string;
  };
  dashboard: {
    welcome: string;
    subtitle: string;
    reviewDueBtn: string;
    importLessonBtn: string;
    kpiSavedTerms: string;
    kpiMasteredAcross: string;
    kpiDueSrs: string;
    kpiStartSm2: string;
    kpiImportedLessons: string;
    kpiPracticeQuizzes: string;
    kpiQuizDesc: string;
    yourLessons: string;
    importNewMaterial: string;
    noLessonsTitle: string;
    noLessonsDesc: string;
    goToImportHub: string;
    savedTermsCount: string;
    openWorkspace: string;
    statusProcessing: string;
    statusFailed: string;
    statusCompleted: string;
    statusInProgress: string;
    vocabDecks: string;
    openVault: string;
    noDecksHint: string;
    recentPractice: string;
    noPracticeHint: string;
    practiceSetLabel: string;
    resume: string;
    targetBandBadge: string;
  };
  importHub: {
    title: string;
    subtitle: string;
    tabReadingText: string;
    tabReadingOcr: string;
    tabListening: string;
    pasteTitle: string;
    pasteDesc: string;
    loadSamplePassage: string;
    lessonTitle: string;
    topicOptional: string;
    passageContent: string;
    passagePlaceholder: string;
    createReadingBtn: string;
    ocrTitle: string;
    ocrDesc: string;
    chooseImages: string;
    imagesHint: string;
    selectedImages: string;
    clearAll: string;
    extractPreviewBtn: string;
    extractingBtn: string;
    extractedPreviewTitle: string;
    columnsDetected: string;
    saveOpenReadingBtn: string;
    listeningTitle: string;
    listeningDesc: string;
    fillSampleTranscript: string;
    audioFileLabel: string;
    selectAudioPrompt: string;
    audioHint: string;
    readyForUpload: string;
    browse: string;
    transcriptOptionalLabel: string;
    transcriptPlaceholder: string;
    uploadAlignBtn: string;
    uploadTranscribeBtn: string;
    processingTitle: string;
    processingDesc: string;
  };
  workspace: {
    studyMode: string;
    testMode: string;
    savedCount: string;
    pinnedCount: string;
    completeLesson: string;
    completeAnalyze: string;
    enrichingVocab: string;
    testModeBannerTitle: string;
    testModeBannerDesc: string;
    studyModeBannerTitle: string;
    studyModeBannerDesc: string;
    tabReadingPassage: string;
    tabListeningPlayer: string;
    tabVocabTable: string;
    silentlyPinned: string;
    lessonVocab: string;
    emptyTestSidebar: string;
    emptyStudySidebar: string;
    hiddenInTestMode: string;
    pinnedPendingEnrich: string;
    finishOpenTable: string;
    lookingUp: string;
    notInQuickDict: string;
    contextualAiBtn: string;
    analyzingContext: string;
    ieltsParaphrases: string;
    sourceContext: string;
    newExample: string;
    cachedInsight: string;
    localFallback: string;
    saveToLessonVocab: string;
    savedToast: string;
    pinnedToast: string;
    vocabTableTitle: string;
    vocabTableDesc: string;
    selectDeckPlaceholder: string;
    assignBatchDeck: string;
    newDeckPlaceholder: string;
    addDeckBtn: string;
    practiceDynamicQuiz: string;
    emptyVocabTable: string;
    colTermIpa: string;
    colPos: string;
    colMeaningVi: string;
    colSourceSentence: string;
    colSynonyms: string;
    colTopic: string;
    colExample: string;
    colActions: string;
    speed: string;
    loopSegment: string;
    autoScroll: string;
    renameSpeakerTip: string;
    saveSegment: string;
    processingAudioTitle: string;
    processingAudioDesc: string;
    processingFailedTitle: string;
    returnImportHub: string;
  };
  practice: {
    title: string;
    subtitle: string;
    answered: string;
    scoreTitle: string;
    flaggedNotice: string;
    perfectNotice: string;
    reviewFlaggedBtn: string;
    openVaultBtn: string;
    completedPct: string;
    typeMcq: string;
    typeCloze: string;
    typeParaphrase: string;
    correct: string;
    needsReview: string;
    hint: string;
    typeTermPlaceholder: string;
    paraphraseInstruction: string;
    targetTermsCol: string;
    paraphrasesCol: string;
    selectPrompt: string;
    correctAnswer: string;
    correctPairs: string;
    submitGradeBtn: string;
  };
  vault: {
    yourDecks: string;
    allVocabulary: string;
    unassigned: string;
    newDeckPlaceholder: string;
    srsCardTitle: string;
    srsDueDesc: string;
    startDueReview: string;
    title: string;
    subtitle: string;
    practiceQuizBtn: string;
    searchPlaceholder: string;
    allTopics: string;
    allSkills: string;
    allMastery: string;
    masteryNew: string;
    masteryLearning: string;
    masteryMastered: string;
    selectedCount: string;
    removeFromDeck: string;
    moveToPrefix: string;
    applyDeckBtn: string;
    deleteSelectedBtn: string;
    loadingVault: string;
    emptyVault: string;
    colTerm: string;
    colMeaning: string;
    colSourceContext: string;
    colTagsMastery: string;
    colAction: string;
  };
  review: {
    allCaughtUpTitle: string;
    allCaughtUpDesc: string;
    importNewLesson: string;
    browseVault: string;
    sessionCompleteTitle: string;
    sessionCompleteDesc: string;
    againHard: string;
    goodMedium: string;
    easyMastered: string;
    checkMoreDue: string;
    backDashboard: string;
    headerTitle: string;
    cardProgress: string;
    originalContextLabel: string;
    revealMeaningBtn: string;
    flipTipPrefix: string;
    flipTipSuffix: string;
    meaningViLabel: string;
    noMeaningSaved: string;
    synonymsLabel: string;
    exampleLabel: string;
  };
  profile: {
    title: string;
    subtitle: string;
    memberSince: string;
    targetBand: string;
    notSet: string;
    dailyGoal: string;
    cardsPerDay: string;
    statLessons: string;
    statVocabs: string;
    statMastered: string;
    statQuizzes: string;
    personalInfoTitle: string;
    personalInfoDesc: string;
    displayName: string;
    emailReadonly: string;
    bioLabel: string;
    bioPlaceholder: string;
    avatarUrlLabel: string;
    avatarUrlPlaceholder: string;
    targetBandLabel: string;
    dailyGoalLabel: string;
    saveProfileBtn: string;
    profileSavedMsg: string;
    preferencesTitle: string;
    preferencesDesc: string;
    displayLanguageLabel: string;
    displayLanguageHint: string;
    ttsAccentLabel: string;
    accentUk: string;
    accentUs: string;
    testPronunciation: string;
    securityTitle: string;
    securityDesc: string;
    currentPassword: string;
    newPassword: string;
    confirmPassword: string;
    changePasswordBtn: string;
    passwordMismatch: string;
    passwordUpdatedMsg: string;
    oauthPasswordNote: string;
  };
}

export const DICTIONARIES: Record<Locale, Dictionary> = {
  vi: {
    common: {
      appTagline: "Không gian học từ vựng IELTS theo ngữ cảnh",
      signIn: "Đăng nhập",
      signOut: "Đăng xuất",
      register: "Đăng ký",
      getStarted: "Bắt đầu ngay",
      save: "Lưu",
      saved: "Đã lưu!",
      cancel: "Hủy",
      delete: "Xóa",
      edit: "Sửa",
      loading: "Đang tải...",
      back: "Quay lại",
      language: "Ngôn ngữ",
      vietnamese: "Tiếng Việt",
      english: "English",
    },
    nav: {
      dashboard: "Tổng quan",
      importHub: "Nhập bài học",
      vocabVault: "Kho từ vựng",
      srsReview: "Ôn tập SRS",
      profile: "Trang cá nhân",
    },
    landing: {
      badge: "Không bao giờ học từ vựng rời rạc khỏi ngữ cảnh",
      heroTitlePrefix: "Chinh phục từ vựng IELTS ngay trong bài ",
      heroTitleHighlight: "Reading & Listening",
      heroTitleSuffix: " thực tế",
      heroSubtitle:
        "Nhập bất kỳ bài đọc Cambridge (dán văn bản hoặc chụp ảnh sách OCR) hay file nghe IELTS. Chuyển đổi linh hoạt giữa Study Mode (tra nhanh khi di chuột + AI phân tích cụm từ) và Test Mode (giả lập thi thật, ghim từ âm thầm), rồi biến từ đã lưu thành Quiz động, thẻ ôn SM-2 và file Excel/Anki.",
      ctaStart: "Bắt đầu học miễn phí",
      ctaDemo: "Dùng thử tài khoản mẫu",
      features: [
        {
          title: "Tra từ 2 tầng siêu tốc cho Reading",
          desc: "Di chuột tra từ đơn dưới 50ms bằng từ điển Anh–Việt cục bộ, kết hợp AI ngữ cảnh (OpenRouter) phân tích phrasal verb & collocation.",
        },
        {
          title: "Tách biệt tuyệt đối Study & Test Mode",
          desc: "Mô phỏng phòng thi thật ở Test Mode: không lộ bất kỳ nghĩa nào khi đang đọc/nghe — chỉ ghim âm thầm để AI tổng hợp sau khi làm bài.",
        },
        {
          title: "Luyện nghe kiểu Language Reactor",
          desc: "Tải audio IELTS kèm hoặc không kèm transcript. Đồng bộ lời thoại theo từng người nói, click để tua, đổi tốc độ và lặp câu để shadowing.",
        },
        {
          title: "Tự động tạo bảng từ vựng IELTS 8 cột",
          desc: "Hoàn thành bài học để AI tự tổng hợp IPA, từ loại, nghĩa tiếng Việt sát ngữ cảnh, từ đồng nghĩa IELTS, chủ đề và câu gốc.",
        },
        {
          title: "Quiz động & Lặp lại ngắt quãng SM-2",
          desc: "Luyện tập với trắc nghiệm, điền từ trong câu hoàn toàn mới và nối paraphrase. Từ làm sai tự động được ưu tiên ôn lại sớm hơn.",
        },
        {
          title: "Kho từ cá nhân & Xuất file tiện lợi",
          desc: "Phân loại theo Deck, lọc theo kỹ năng/chủ đề/mức độ thuộc và xuất mượt sang CSV (UTF-8), Excel (.xlsx) hoặc thẻ Anki.",
        },
      ],
    },
    auth: {
      welcomeBack: "Chào mừng trở lại",
      loginSubtitle: "Đăng nhập để tiếp tục các bài IELTS Reading & Listening của bạn.",
      email: "Email",
      password: "Mật khẩu",
      invalidCreds: "Email hoặc mật khẩu không đúng.",
      signInFailed: "Đăng nhập thất bại. Vui lòng thử lại.",
      demoBoxTitle: "Tài khoản dùng thử có sẵn dữ liệu",
      autoFill: "Tự điền nhanh",
      noAccount: "Chưa có tài khoản?",
      createOne: "Tạo tài khoản mới",
      createAccountTitle: "Tạo tài khoản mới",
      createAccountSubtitle:
        "Xây dựng kho từ vựng IELTS theo ngữ cảnh và lịch ôn tập SM-2 cá nhân.",
      fullName: "Họ và tên",
      passwordHint: "Tối thiểu 6 ký tự",
      createAccountBtn: "Tạo tài khoản",
      haveAccount: "Đã có tài khoản?",
    },
    dashboard: {
      welcome: "Chào mừng trở lại,",
      subtitle:
        "Nhập bài Reading hoặc Listening mới, thu thập từ vựng theo ngữ cảnh và hoàn thành hàng đợi ôn tập SM-2 mỗi ngày.",
      reviewDueBtn: "Ôn thẻ đến hạn",
      importLessonBtn: "Nhập bài mới",
      kpiSavedTerms: "Từ vựng ngữ cảnh đã lưu",
      kpiMasteredAcross: "đã thuộc trong",
      kpiDueSrs: "Thẻ cần ôn SRS hôm nay",
      kpiStartSm2: "Bắt đầu phiên ôn SM-2",
      kpiImportedLessons: "Bài học đã nhập",
      kpiPracticeQuizzes: "Bài luyện tập Quiz",
      kpiQuizDesc: "Trắc nghiệm, Điền từ câu mới & Paraphrase",
      yourLessons: "Bài học của bạn",
      importNewMaterial: "+ Nhập tài liệu mới",
      noLessonsTitle: "Chưa có bài học nào",
      noLessonsDesc:
        "Dán một bài đọc IELTS, tải ảnh chụp trang sách để OCR hoặc tải file nghe Listening lên để bắt đầu.",
      goToImportHub: "Đi tới trang Nhập bài học",
      savedTermsCount: "từ đã lưu",
      openWorkspace: "Mở bài học →",
      statusProcessing: "Đang xử lý...",
      statusFailed: "Thất bại",
      statusCompleted: "Đã hoàn thành",
      statusInProgress: "Đang học",
      vocabDecks: "Bộ thẻ (Decks)",
      openVault: "Mở Kho từ",
      noDecksHint: "Chưa có bộ thẻ nào. Bạn có thể tạo mới trong Kho từ vựng.",
      recentPractice: "Lịch sử luyện tập gần đây",
      noPracticeHint:
        "Hoàn thành bài học hoặc chọn một Deck trong Kho từ để tạo bài luyện tập IELTS.",
      practiceSetLabel: "Bộ bài tập IELTS",
      resume: "Làm tiếp",
      targetBandBadge: "Mục tiêu Band",
    },
    importHub: {
      title: "Trung tâm Nhập bài học",
      subtitle:
        "Đưa bài đọc Cambridge IELTS (dán chữ hoặc chụp ảnh sách OCR) hoặc file nghe Listening vào không gian học tương tác.",
      tabReadingText: "Reading (Văn bản)",
      tabReadingOcr: "Reading (Ảnh OCR)",
      tabListening: "Listening (Audio)",
      pasteTitle: "Dán bài đọc IELTS Reading",
      pasteDesc:
        "Các nhãn đoạn văn (như **A**, **B**, **C**) và xuống đoạn được giữ nguyên cho chế độ Study & Test Mode.",
      loadSamplePassage: "Nạp bài mẫu",
      lessonTitle: "Tiêu đề bài học *",
      topicOptional: "Chủ đề IELTS (tùy chọn)",
      passageContent: "Nội dung bài đọc *",
      passagePlaceholder:
        "Dán bài IELTS Reading tại đây. Giữ dòng trống giữa các đoạn A, B, C...",
      createReadingBtn: "Tạo không gian học Reading",
      ocrTitle: "Tải ảnh chụp sách / màn hình (Vision OCR)",
      ocrDesc:
        "Tải 1–8 ảnh trang sách IELTS (.jpg, .png, .webp, tối đa 10 MB/ảnh). Vision AI qua OpenRouter tự đọc đúng thứ tự 2 cột và bỏ số trang/tiêu đề thừa.",
      chooseImages: "Bấm để chọn ảnh trang sách",
      imagesHint: "Hỗ trợ JPG, PNG, WEBP • Tối đa 10 MB/ảnh • Hỗ trợ nhiều trang",
      selectedImages: "Ảnh đã chọn",
      clearAll: "Xóa tất cả",
      extractPreviewBtn: "Trích xuất văn bản (Xem trước)",
      extractingBtn: "Đang đọc ảnh bằng Vision AI (OpenRouter)...",
      extractedPreviewTitle: "Bản xem trước Markdown (Có thể chỉnh sửa)",
      columnsDetected: "cột văn bản được nhận diện",
      saveOpenReadingBtn: "Lưu & Mở không gian Reading",
      listeningTitle: "Nhập bài nghe IELTS Listening",
      listeningDesc:
        "Tải file âm thanh riêng (tự động nhận diện giọng nói + phân tách người nói) HOẶC tải kèm transcript có sẵn để căn mốc thời gian.",
      fillSampleTranscript: "Điền transcript mẫu",
      audioFileLabel: "File âm thanh (.mp3, .wav, .m4a, .ogg — tối đa 50 MB) *",
      selectAudioPrompt: "Chọn file nghe IELTS Listening",
      audioHint: "Hỗ trợ MP3, WAV, M4A, OGG tối đa 50 MB",
      readyForUpload: "MB sẵn sàng tải lên",
      browse: "Chọn file",
      transcriptOptionalLabel:
        "Transcript có sẵn (Tùy chọn — để trống để tự động ASR + phân tách người nói)",
      transcriptPlaceholder:
        "Tùy chọn: dán transcript kèm nhãn người nói để căn thời gian:\nInterviewer: Welcome to today's talk...\nDr. Morris: Thank you for having me...",
      uploadAlignBtn: "Tải Audio & Căn mốc Transcript",
      uploadTranscribeBtn: "Tải Audio & Tự động Chuyển chữ",
      processingTitle: "Đang xử lý bài nghe",
      processingDesc:
        "Hệ thống đang phân tách người nói và căn mốc thời gian ở nền. Bạn sẽ được tự động chuyển vào bài học khi xong...",
    },
    workspace: {
      studyMode: "Chế độ Học",
      testMode: "Chế độ Thi",
      savedCount: "Đã lưu",
      pinnedCount: "Đã ghim",
      completeLesson: "Hoàn thành bài",
      completeAnalyze: "Hoàn thành & Phân tích",
      enrichingVocab: "Đang phân tích AI...",
      testModeBannerTitle: "Đang bật Chế độ Thi (Test Mode):",
      testModeBannerDesc:
        "Toàn bộ tra nghĩa và popup đã tắt. Click từ đơn hoặc bôi đen cụm từ để ghim âm thầm, AI sẽ phân tích sau khi bạn bấm Hoàn thành bài.",
      studyModeBannerTitle: "Đang bật Chế độ Học (Study Mode):",
      studyModeBannerDesc:
        "Di chuột vào từ đơn để tra nhanh <50ms, hoặc click / bôi đen cụm từ để AI phân tích nghĩa theo đúng ngữ cảnh câu.",
      tabReadingPassage: "Bài đọc",
      tabListeningPlayer: "Trình nghe",
      tabVocabTable: "Bảng từ vựng",
      silentlyPinned: "Từ đã ghim âm thầm",
      lessonVocab: "Từ vựng trong bài",
      emptyTestSidebar:
        "Click vào từ chưa biết hoặc kéo bôi đen cụm từ để ghim âm thầm mà không làm gián đoạn lúc làm bài.",
      emptyStudySidebar:
        "Di chuột để tra nhanh nghĩa tiếng Việt, hoặc bôi đen cụm từ/phrasal verb để lưu vào đây.",
      hiddenInTestMode: "Đã lưu câu gốc • Nghĩa đang ẩn ở Chế độ Thi",
      pinnedPendingEnrich: "Đã ghim — bấm Hoàn thành bài để AI phân tích",
      finishOpenTable: "Hoàn thành & Mở Bảng từ vựng đầy đủ",
      lookingUp: "Đang tra từ...",
      notInQuickDict: "Chưa có trong từ điển nhanh — bấm AI Ngữ cảnh để phân tích chi tiết.",
      contextualAiBtn: "AI Ngữ cảnh",
      analyzingContext: "Đang phân tích nghĩa IELTS theo ngữ cảnh...",
      ieltsParaphrases: "Từ đồng nghĩa / Paraphrase IELTS",
      sourceContext: "Câu ngữ cảnh gốc",
      newExample: "Ví dụ mới",
      cachedInsight: "Kết quả AI đã lưu cache",
      localFallback: "Từ điển cục bộ dự phòng",
      saveToLessonVocab: "Lưu vào từ vựng bài học",
      savedToast: "Đã lưu từ kèm câu ngữ cảnh gốc",
      pinnedToast: "Đã ghim âm thầm",
      vocabTableTitle: "Bảng từ vựng IELTS sau bài học",
      vocabTableDesc:
        "Chỉnh sửa trực tiếp từng dòng, lưu cả danh sách vào Deck, xuất CSV/Excel/Anki hoặc làm Quiz ngay.",
      selectDeckPlaceholder: "Chọn bộ thẻ (Deck)...",
      assignBatchDeck: "Gán tất cả vào Deck",
      newDeckPlaceholder: "Tên Deck mới...",
      addDeckBtn: "Tạo",
      practiceDynamicQuiz: "Luyện tập Quiz động",
      emptyVocabTable:
        "Chưa có từ vựng nào được lưu từ bài học này. Hãy quay lại bài đọc/nghe và chọn từ vựng trước nhé!",
      colTermIpa: "Từ vựng & IPA",
      colPos: "Từ loại",
      colMeaningVi: "Nghĩa tiếng Việt (Ngữ cảnh)",
      colSourceSentence: "Câu ngữ cảnh gốc",
      colSynonyms: "Đồng nghĩa / Paraphrase",
      colTopic: "Chủ đề",
      colExample: "Ví dụ bổ sung",
      colActions: "Thao tác",
      speed: "Tốc độ:",
      loopSegment: "Lặp câu",
      autoScroll: "Tự cuộn",
      renameSpeakerTip: "Bấm để đổi tên người nói này trên toàn bài",
      saveSegment: "Lưu đoạn",
      processingAudioTitle: "Đang chuyển chữ & căn mốc âm thanh...",
      processingAudioDesc:
        "Hệ thống đang xử lý phân tách người nói ở nền. Trang sẽ tự cập nhật ngay khi sẵn sàng.",
      processingFailedTitle: "Xử lý bài nghe thất bại",
      returnImportHub: "Quay lại trang Nhập bài học",
    },
    practice: {
      title: "Trung tâm Luyện tập IELTS Động",
      subtitle: "Trắc nghiệm ngữ cảnh • Điền từ câu mới • Nối Paraphrase học thuật",
      answered: "đã trả lời",
      scoreTitle: "Kết quả:",
      flaggedNotice:
        "từ làm sai đã tự động được đánh dấu để ôn tập sớm hơn trong hàng đợi SM-2.",
      perfectNotice: "Xuất sắc! Bạn đã trả lời chính xác toàn bộ bài luyện tập này.",
      reviewFlaggedBtn: "Ôn ngay các từ làm sai",
      openVaultBtn: "Mở Kho từ vựng",
      completedPct: "% đã hoàn thành",
      typeMcq: "Trắc nghiệm (MCQ)",
      typeCloze: "Điền từ ngữ cảnh mới",
      typeParaphrase: "Nối Paraphrase",
      correct: "Chính xác",
      needsReview: "Cần ôn lại (Đã gắn cờ SRS)",
      hint: "Gợi ý:",
      typeTermPlaceholder: "Hoặc gõ trực tiếp từ cần điền...",
      paraphraseInstruction:
        "(Bấm chọn 1 từ bên trái, sau đó bấm cụm đồng nghĩa tương ứng bên phải)",
      targetTermsCol: "Từ vựng IELTS mục tiêu",
      paraphrasesCol: "Paraphrase / Từ đồng nghĩa học thuật",
      selectPrompt: "Chọn...",
      correctAnswer: "Đáp án đúng:",
      correctPairs: "Cặp ghép đúng:",
      submitGradeBtn: "Nộp bài & Chấm điểm",
    },
    vault: {
      yourDecks: "Bộ thẻ của bạn",
      allVocabulary: "Tất cả từ vựng",
      unassigned: "Chưa gán Deck",
      newDeckPlaceholder: "Tên Deck mới...",
      srsCardTitle: "Ôn tập ngắt quãng SM-2",
      srsDueDesc: "thẻ đang đến hạn ôn tập chủ động ngay lúc này.",
      startDueReview: "Bắt đầu ôn thẻ đến hạn",
      title: "Kho từ vựng cá nhân",
      subtitle: "Mỗi từ vựng luôn giữ nguyên câu ngữ cảnh gốc từ bài Reading hoặc Listening.",
      practiceQuizBtn: "Làm bài Quiz",
      searchPlaceholder: "Tìm theo từ, nghĩa tiếng Việt hoặc câu gốc...",
      allTopics: "Tất cả chủ đề",
      allSkills: "Tất cả kỹ năng",
      allMastery: "Tất cả mức độ",
      masteryNew: "Mới (New)",
      masteryLearning: "Đang học (Learning)",
      masteryMastered: "Đã thuộc (Mastered)",
      selectedCount: "mục đang chọn",
      removeFromDeck: "Bỏ khỏi Deck",
      moveToPrefix: "Chuyển vào:",
      applyDeckBtn: "Áp dụng Deck",
      deleteSelectedBtn: "Xóa đã chọn",
      loadingVault: "Đang tải kho từ vựng...",
      emptyVault: "Không có từ vựng nào khớp với bộ lọc hiện tại.",
      colTerm: "Từ vựng",
      colMeaning: "Nghĩa (VI)",
      colSourceContext: "Câu ngữ cảnh gốc",
      colTagsMastery: "Nhãn & Mức độ",
      colAction: "Xóa",
    },
    review: {
      allCaughtUpTitle: "Tuyệt vời! Bạn đã ôn hết thẻ hôm nay",
      allCaughtUpDesc:
        "Hiện không còn thẻ nào đến hạn ôn tập. Hãy nhập thêm bài Reading/Listening mới hoặc luyện Quiz trong Kho từ nhé.",
      importNewLesson: "Nhập bài học mới",
      browseVault: "Xem Kho từ vựng",
      sessionCompleteTitle: "Hoàn thành phiên ôn tập!",
      sessionCompleteDesc:
        "Bạn đã ôn xong các thẻ từ vựng IELTS theo ngữ cảnh. Lịch lặp lại SM-2 đã được cập nhật.",
      againHard: "Lại (Khó)",
      goodMedium: "Tốt (Vừa)",
      easyMastered: "Dễ (Thuộc)",
      checkMoreDue: "Kiểm tra thêm thẻ đến hạn",
      backDashboard: "Về trang Tổng quan",
      headerTitle: "Thẻ ôn tập ngữ cảnh SM-2",
      cardProgress: "Thẻ",
      originalContextLabel: "Câu ngữ cảnh gốc",
      revealMeaningBtn: "Hiện nghĩa theo ngữ cảnh",
      flipTipPrefix: "Mẹo: nhấn phím",
      flipTipSuffix: "để lật thẻ nhanh",
      meaningViLabel: "Nghĩa tiếng Việt theo ngữ cảnh",
      noMeaningSaved: "Chưa có nghĩa tiếng Việt cho từ này.",
      synonymsLabel: "Từ đồng nghĩa / Paraphrase IELTS",
      exampleLabel: "Ví dụ IELTS bổ sung",
    },
    profile: {
      title: "Quản lý trang cá nhân",
      subtitle:
        "Cập nhật thông tin hồ sơ, mục tiêu điểm IELTS, ngôn ngữ hiển thị và bảo mật tài khoản.",
      memberSince: "Tham gia từ",
      targetBand: "Mục tiêu IELTS",
      notSet: "Chưa đặt",
      dailyGoal: "Mục tiêu ôn mỗi ngày",
      cardsPerDay: "thẻ / ngày",
      statLessons: "Bài học",
      statVocabs: "Từ đã lưu",
      statMastered: "Đã thuộc",
      statQuizzes: "Bài Quiz",
      personalInfoTitle: "Thông tin cá nhân & Mục tiêu IELTS",
      personalInfoDesc: "Hiển thị trong không gian học tập và thống kê cá nhân của bạn.",
      displayName: "Tên hiển thị *",
      emailReadonly: "Email tài khoản",
      bioLabel: "Ghi chú / Mục tiêu học tập",
      bioPlaceholder: "VD: Mục tiêu IELTS 7.5 vào tháng 10, tập trung Reading & Listening...",
      avatarUrlLabel: "Link ảnh đại diện (tùy chọn)",
      avatarUrlPlaceholder: "https://example.com/avatar.jpg",
      targetBandLabel: "Mục tiêu Band IELTS",
      dailyGoalLabel: "Số thẻ SRS mục tiêu mỗi ngày",
      saveProfileBtn: "Lưu thông tin hồ sơ",
      profileSavedMsg: "Đã cập nhật trang cá nhân thành công!",
      preferencesTitle: "Ngôn ngữ hiển thị & Phát âm",
      preferencesDesc:
        "Chọn ngôn ngữ giao diện ưa thích và giọng đọc tiếng Anh mặc định khi bấm nghe từ vựng.",
      displayLanguageLabel: "Ngôn ngữ giao diện",
      displayLanguageHint:
        "Áp dụng ngay lập tức cho toàn bộ trang và tự động lưu vào tài khoản của bạn.",
      ttsAccentLabel: "Giọng đọc phát âm tiếng Anh (Web Speech)",
      accentUk: "Anh - Anh (British en-GB)",
      accentUs: "Anh - Mỹ (American en-US)",
      testPronunciation: "Nghe thử phát âm",
      securityTitle: "Đổi mật khẩu & Bảo mật",
      securityDesc: "Cập nhật mật khẩu đăng nhập cho tài khoản email của bạn.",
      currentPassword: "Mật khẩu hiện tại",
      newPassword: "Mật khẩu mới (tối thiểu 6 ký tự)",
      confirmPassword: "Xác nhận mật khẩu mới",
      changePasswordBtn: "Cập nhật mật khẩu",
      passwordMismatch: "Mật khẩu xác nhận không khớp.",
      passwordUpdatedMsg: "Đã đổi mật khẩu thành công!",
      oauthPasswordNote:
        "Tài khoản đăng nhập bằng Google chưa có mật khẩu cục bộ — bạn có thể đặt mật khẩu mới bên dưới nếu muốn đăng nhập thêm bằng email.",
    },
  },
  en: {
    common: {
      appTagline: "Active Immersion Studio",
      signIn: "Sign in",
      signOut: "Sign out",
      register: "Register",
      getStarted: "Get Started",
      save: "Save",
      saved: "Saved!",
      cancel: "Cancel",
      delete: "Delete",
      edit: "Edit",
      loading: "Loading...",
      back: "Back",
      language: "Language",
      vietnamese: "Tiếng Việt",
      english: "English",
    },
    nav: {
      dashboard: "Dashboard",
      importHub: "Import Hub",
      vocabVault: "Vocab Vault",
      srsReview: "SRS Review",
      profile: "Profile",
    },
    landing: {
      badge: "Never memorize isolated word lists again",
      heroTitlePrefix: "Master IELTS Vocabulary Inside Real ",
      heroTitleHighlight: "Reading & Listening",
      heroTitleSuffix: " Context",
      heroSubtitle:
        "Import any Cambridge passage (text or book photo OCR) or IELTS audio recording. Switch seamlessly between Study Mode (instant hover + AI collocation popups) and Test Mode (zero spoilers, silent pinning), then turn saved phrases into dynamic quizzes, SM-2 flashcards, and Anki/Excel exports.",
      ctaStart: "Start Learning Free",
      ctaDemo: "Try Demo Account",
      features: [
        {
          title: "2-Tier Instant Reading Lookup",
          desc: "Sub-50ms single-word hover tooltips powered by a local English–Vietnamese dictionary, plus OpenRouter contextual AI for phrasal verbs & collocations.",
        },
        {
          title: "Strict Study vs. Test Mode",
          desc: "Simulate real exam conditions in Test Mode: zero definitions revealed while reading or listening—just silent pinning for post-lesson AI analysis.",
        },
        {
          title: "Language Reactor-Style Listening",
          desc: "Upload IELTS audio with or without a transcript. Speaker-diarized segments sync to playback with click-to-seek, speed controls, and shadowing loop.",
        },
        {
          title: "Automatic IELTS Vocab Tables",
          desc: "Complete any lesson to batch-generate IPA, POS, contextual Vietnamese meaning, IELTS paraphrases, topic tags, and original source sentences.",
        },
        {
          title: "Dynamic Quizzes & SM-2 SRS",
          desc: "Practice with MCQ, brand-new Cloze contexts, and Paraphrase Matching. Missed terms automatically surface earlier in your SM-2 flashcard queue.",
        },
        {
          title: "Portable Vault & Exports",
          desc: "Organize decks, filter by skill/topic/mastery, and export cleanly to UTF-8 CSV, formatted Excel (.xlsx), or Anki-ready flashcards.",
        },
      ],
    },
    auth: {
      welcomeBack: "Welcome back",
      loginSubtitle: "Sign in to continue your IELTS Reading & Listening sessions.",
      email: "Email",
      password: "Password",
      invalidCreds: "Invalid email or password.",
      signInFailed: "Sign in failed. Please try again.",
      demoBoxTitle: "Seeded Demo Account",
      autoFill: "Auto-fill",
      noAccount: "Don't have an account?",
      createOne: "Create one",
      createAccountTitle: "Create your account",
      createAccountSubtitle:
        "Build your personal IELTS contextual vocabulary vault and SM-2 review schedule.",
      fullName: "Full name",
      passwordHint: "At least 6 characters",
      createAccountBtn: "Create Account",
      haveAccount: "Already have an account?",
    },
    dashboard: {
      welcome: "Welcome back,",
      subtitle:
        "Import an IELTS passage or listening recording, collect contextual vocabulary, and keep your SM-2 queue clear.",
      reviewDueBtn: "Review Due",
      importLessonBtn: "Import Lesson",
      kpiSavedTerms: "Saved Contextual Terms",
      kpiMasteredAcross: "mastered across",
      kpiDueSrs: "Due for SRS Review",
      kpiStartSm2: "Start SM-2 session",
      kpiImportedLessons: "Imported Lessons",
      kpiPracticeQuizzes: "Practice Quizzes",
      kpiQuizDesc: "MCQ, New-Context Cloze & Paraphrase",
      yourLessons: "Your Lessons",
      importNewMaterial: "+ Import new material",
      noLessonsTitle: "No lessons yet",
      noLessonsDesc:
        "Paste a Reading passage, upload book screenshots for Vision OCR, or upload an IELTS Listening audio file.",
      goToImportHub: "Go to Import Hub",
      savedTermsCount: "saved terms",
      openWorkspace: "Open Workspace →",
      statusProcessing: "Processing...",
      statusFailed: "Failed",
      statusCompleted: "Completed",
      statusInProgress: "In Progress",
      vocabDecks: "Vocabulary Decks",
      openVault: "Open Vault",
      noDecksHint: "No decks yet. Create one inside Vocab Vault.",
      recentPractice: "Recent Practice Runs",
      noPracticeHint:
        "Complete a lesson or pick a Deck in Vault to generate a dynamic IELTS practice quiz.",
      practiceSetLabel: "IELTS Practice Set",
      resume: "Resume",
      targetBandBadge: "Target Band",
    },
    importHub: {
      title: "Import Hub",
      subtitle:
        "Bring your own Cambridge IELTS Reading passages (raw text or book photos) or Listening audio recordings into an interactive contextual workspace.",
      tabReadingText: "Reading Text",
      tabReadingOcr: "Reading OCR",
      tabListening: "Listening Audio",
      pasteTitle: "Paste IELTS Reading Passage",
      pasteDesc:
        "Paragraph labels (e.g. **A**, **B**, **C**) and breaks are preserved cleanly for Study & Test Mode.",
      loadSamplePassage: "Load Sample Passage",
      lessonTitle: "Lesson Title *",
      topicOptional: "IELTS Topic (optional)",
      passageContent: "Reading Passage Content *",
      passagePlaceholder:
        "Paste your IELTS Reading passage here. Keep blank lines between paragraphs (A, B, C...)...",
      createReadingBtn: "Create Reading Workspace",
      ocrTitle: "Upload Book Photos / Screenshots (Vision OCR)",
      ocrDesc:
        "Upload 1–8 photos of printed Cambridge IELTS passages (.jpg, .png, .webp, max 10 MB each). OpenRouter Vision AI preserves 2-column reading order and strips headers/page numbers.",
      chooseImages: "Click to choose passage images",
      imagesHint: "JPG, PNG, or WEBP • Up to 10 MB per file • Multi-page supported",
      selectedImages: "Selected images",
      clearAll: "Clear all",
      extractPreviewBtn: "Extract Clean Text (Preview)",
      extractingBtn: "Extracting Passage via OpenRouter Vision AI...",
      extractedPreviewTitle: "Extracted Markdown Preview (Editable)",
      columnsDetected: "column layout detected",
      saveOpenReadingBtn: "Save & Open Reading Workspace",
      listeningTitle: "Import IELTS Listening Audio",
      listeningDesc:
        "Upload audio alone (auto ASR + Speaker Diarization) OR upload audio + existing transcript for Forced Alignment timestamp sync.",
      fillSampleTranscript: "Fill Sample Transcript",
      audioFileLabel: "Audio File (.mp3, .wav, .m4a, .ogg — max 50 MB) *",
      selectAudioPrompt: "Select an IELTS Listening audio file",
      audioHint: "Supports MP3, WAV, M4A, OGG up to 50 MB",
      readyForUpload: "MB ready for upload",
      browse: "Browse",
      transcriptOptionalLabel:
        "Existing Transcript (Optional — leave blank for automatic ASR + Speaker Diarization)",
      transcriptPlaceholder:
        "Optional: paste existing transcript with speaker labels for Forced Alignment:\nInterviewer: Welcome to today's talk...\nDr. Morris: Thank you for having me...",
      uploadAlignBtn: "Upload Audio & Align Transcript",
      uploadTranscribeBtn: "Upload Audio & Transcribe (Diarized)",
      processingTitle: "Processing Listening Track",
      processingDesc:
        "Running speaker diarization and timestamp alignment in the background. You'll be redirected to your synced workspace automatically...",
    },
    workspace: {
      studyMode: "Study Mode",
      testMode: "Test Mode",
      savedCount: "Saved",
      pinnedCount: "Pinned",
      completeLesson: "Complete Lesson",
      completeAnalyze: "Complete Lesson (Analyze",
      enrichingVocab: "Enriching Vocab...",
      testModeBannerTitle: "Test Mode active:",
      testModeBannerDesc:
        "All translations & popups are disabled. Click words or drag phrases to silently pin them for post-lesson AI enrichment.",
      studyModeBannerTitle: "Study Mode:",
      studyModeBannerDesc:
        "Hover any word for instant <50ms lookup, or click/highlight any phrase for contextual IELTS AI analysis.",
      tabReadingPassage: "Reading Passage",
      tabListeningPlayer: "Listening Player",
      tabVocabTable: "Vocab Table",
      silentlyPinned: "Silently Pinned",
      lessonVocab: "Lesson Vocabulary",
      emptyTestSidebar:
        "Click unfamiliar words or highlight phrases in the passage to silently pin them without breaking exam focus.",
      emptyStudySidebar:
        "Hover words for quick Vietnamese meanings, or drag across phrasal verbs & collocations to save them here.",
      hiddenInTestMode: "Context saved • Definition hidden in Test Mode",
      pinnedPendingEnrich: "Pinned — click Complete Lesson to enrich via AI",
      finishOpenTable: "Finish & Open Full Vocab Table",
      lookingUp: "Looking up...",
      notInQuickDict: "Not in quick dictionary — click Contextual AI for in-context meaning.",
      contextualAiBtn: "Contextual AI",
      analyzingContext: "Analyzing contextual IELTS meaning...",
      ieltsParaphrases: "IELTS Paraphrases",
      sourceContext: "Source Context",
      newExample: "New Example",
      cachedInsight: "Cached contextual insight",
      localFallback: "Local dictionary fallback",
      saveToLessonVocab: "Save to Lesson Vocab",
      savedToast: "Saved with source context",
      pinnedToast: "Pinned silently",
      vocabTableTitle: "Post-Lesson IELTS Vocabulary Table",
      vocabTableDesc:
        "Inline-edit any entry, save this batch to a reusable Deck, export to CSV/Excel/Anki, or practice immediately with dynamic exercises.",
      selectDeckPlaceholder: "Select Deck...",
      assignBatchDeck: "Assign Batch to Deck",
      newDeckPlaceholder: "New deck name...",
      addDeckBtn: "Add",
      practiceDynamicQuiz: "Practice Dynamic Quiz",
      emptyVocabTable:
        "No vocabulary items saved from this lesson yet. Highlight words or phrases in the passage/transcript first!",
      colTermIpa: "Term & IPA",
      colPos: "POS",
      colMeaningVi: "Contextual Meaning (VI)",
      colSourceSentence: "Source Context Sentence",
      colSynonyms: "Synonyms / Paraphrases",
      colTopic: "Topic",
      colExample: "Additional Example",
      colActions: "Actions",
      speed: "Speed:",
      loopSegment: "Loop Segment",
      autoScroll: "Auto-scroll",
      renameSpeakerTip: "Click to rename this speaker across all segments",
      saveSegment: "Save Segment",
      processingAudioTitle: "Transcribing & Aligning Audio...",
      processingAudioDesc:
        "Running speaker diarization and segment alignment in the background. This page updates automatically as soon as segments are ready.",
      processingFailedTitle: "Lesson Processing Failed",
      returnImportHub: "Return to Import Hub",
    },
    practice: {
      title: "Dynamic IELTS Practice Hub",
      subtitle: "Multiple Choice • New-Context Cloze • Academic Paraphrase Matching",
      answered: "answered",
      scoreTitle: "Score:",
      flaggedNotice:
        "missed term(s) were automatically flagged for earlier SM-2 Spaced Repetition review.",
      perfectNotice: "Outstanding accuracy! Every term passed this practice round.",
      reviewFlaggedBtn: "Review Flagged Cards",
      openVaultBtn: "Open Vocab Vault",
      completedPct: "% completed",
      typeMcq: "Multiple Choice",
      typeCloze: "New-Context Cloze",
      typeParaphrase: "Paraphrase Matching",
      correct: "Correct",
      needsReview: "Needs Review (Flagged for SRS)",
      hint: "Hint:",
      typeTermPlaceholder: "Or type the exact term...",
      paraphraseInstruction:
        "(Click a term on the left, then click its paraphrase on the right)",
      targetTermsCol: "Target IELTS Terms",
      paraphrasesCol: "Academic Paraphrases / Synonyms",
      selectPrompt: "Select...",
      correctAnswer: "Correct answer:",
      correctPairs: "Correct pairs:",
      submitGradeBtn: "Submit & Grade Quiz",
    },
    vault: {
      yourDecks: "Your Decks",
      allVocabulary: "All Vocabulary",
      unassigned: "Unassigned",
      newDeckPlaceholder: "New deck...",
      srsCardTitle: "SM-2 Spaced Repetition",
      srsDueDesc: "card(s) due for active recall right now.",
      startDueReview: "Start Due Review",
      title: "Personal Vocabulary Vault",
      subtitle: "Every term preserves its original Reading or Listening source sentence.",
      practiceQuizBtn: "Practice Quiz",
      searchPlaceholder: "Search term, meaning, or context...",
      allTopics: "All Topics",
      allSkills: "All Skills",
      allMastery: "All Mastery",
      masteryNew: "New",
      masteryLearning: "Learning",
      masteryMastered: "Mastered",
      selectedCount: "item(s) selected",
      removeFromDeck: "Remove from deck",
      moveToPrefix: "Move to:",
      applyDeckBtn: "Apply Deck",
      deleteSelectedBtn: "Delete Selected",
      loadingVault: "Loading vault...",
      emptyVault: "No vocabulary items match these filters.",
      colTerm: "Term",
      colMeaning: "Meaning (VI)",
      colSourceContext: "Source Context",
      colTagsMastery: "Tags & Mastery",
      colAction: "Action",
    },
    review: {
      allCaughtUpTitle: "All Caught Up!",
      allCaughtUpDesc:
        "No vocabulary cards are due right now. Import a new Reading or Listening lesson, or practice an existing Deck in your Vault.",
      importNewLesson: "Import New Lesson",
      browseVault: "Browse Vocab Vault",
      sessionCompleteTitle: "Review Session Complete!",
      sessionCompleteDesc:
        "You reviewed your contextual IELTS cards. SM-2 intervals have been updated.",
      againHard: "Again (Hard)",
      goodMedium: "Good (Medium)",
      easyMastered: "Easy (Mastered)",
      checkMoreDue: "Check for More Due Cards",
      backDashboard: "Back to Dashboard",
      headerTitle: "SM-2 Contextual Flashcards",
      cardProgress: "Card",
      originalContextLabel: "Original Source Context",
      revealMeaningBtn: "Reveal Contextual Meaning",
      flipTipPrefix: "Tip: press",
      flipTipSuffix: "to flip",
      meaningViLabel: "Contextual Vietnamese Meaning",
      noMeaningSaved: "No Vietnamese meaning saved yet.",
      synonymsLabel: "IELTS Synonyms / Paraphrases",
      exampleLabel: "Additional IELTS Example",
    },
    profile: {
      title: "Personal Profile & Settings",
      subtitle:
        "Manage your account details, IELTS study goals, display language, and security settings.",
      memberSince: "Member since",
      targetBand: "Target Band",
      notSet: "Not set",
      dailyGoal: "Daily review goal",
      cardsPerDay: "cards / day",
      statLessons: "Lessons",
      statVocabs: "Saved Vocab",
      statMastered: "Mastered",
      statQuizzes: "Quizzes",
      personalInfoTitle: "Personal Info & IELTS Goals",
      personalInfoDesc: "Shown across your study workspace and personal progress summary.",
      displayName: "Display Name *",
      emailReadonly: "Account Email",
      bioLabel: "Study Bio / Goal Note",
      bioPlaceholder: "e.g., Aiming for IELTS Band 7.5, focusing on Academic Reading & Listening...",
      avatarUrlLabel: "Avatar Image URL (optional)",
      avatarUrlPlaceholder: "https://example.com/avatar.jpg",
      targetBandLabel: "Target IELTS Band",
      dailyGoalLabel: "Daily SRS Card Goal",
      saveProfileBtn: "Save Profile",
      profileSavedMsg: "Profile updated successfully!",
      preferencesTitle: "Display Language & Pronunciation",
      preferencesDesc:
        "Choose your preferred interface language and default English pronunciation accent.",
      displayLanguageLabel: "Interface Language",
      displayLanguageHint:
        "Applies immediately across the app and persists to your account.",
      ttsAccentLabel: "English Pronunciation Accent (Web Speech)",
      accentUk: "British English (en-GB)",
      accentUs: "American English (en-US)",
      testPronunciation: "Test Pronunciation",
      securityTitle: "Password & Account Security",
      securityDesc: "Update your sign-in password for email credentials.",
      currentPassword: "Current Password",
      newPassword: "New Password (min 6 characters)",
      confirmPassword: "Confirm New Password",
      changePasswordBtn: "Update Password",
      passwordMismatch: "New password and confirmation do not match.",
      passwordUpdatedMsg: "Password updated successfully!",
      oauthPasswordNote:
        "Your Google OAuth account does not have a local password yet—you can set one below to also sign in with email.",
    },
  },
};

export function getDictionary(locale: Locale): Dictionary {
  return DICTIONARIES[locale] ?? DICTIONARIES[DEFAULT_LOCALE];
}
