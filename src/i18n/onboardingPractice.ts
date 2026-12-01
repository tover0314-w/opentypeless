const keys = [
  'title',
  'instructions',
  'sentence',
  'shortcutError',
  'placeholder',
  'window',
  'waiting',
  'sample',
] as const

const values: Record<string, readonly string[]> = {
  en: [
    'Try one sentence',
    'Use your shortcut to start. Finish with ✓ in the floating capsule.',
    'Move tomorrow’s meeting to three, actually three thirty.',
    'Shortcut registration failed. Check Accessibility and Input Monitoring in the permissions step.',
    'Your text appears here when you finish.',
    'Practice window',
    'Ready for input',
    'Sample output',
  ],
  zh: [
    '说一句，试试看',
    '按快捷键开始，说完在悬浮胶囊中点击 ✓。',
    '明天的会议改到三点，哦不对，是三点半。',
    '快捷键尚未注册成功。请返回权限页检查辅助功能与输入监控授权。',
    '说完后，文字会出现在这里。',
    '体验窗口',
    '等待输入',
    '示例结果',
  ],
  ko: [
    '한 문장 말해 보세요',
    '단축키로 시작하고, 말을 마치면 플로팅 캡슐에서 ✓를 누르세요.',
    '내일 회의를 세 시로, 아니 세 시 반으로 변경해 주세요.',
    '단축키 등록에 실패했습니다. 권한 단계에서 손쉬운 사용 및 입력 모니터링 권한을 확인하세요.',
    '말을 마치면 여기에 텍스트가 표시됩니다.',
    '연습 창',
    '입력 대기 중',
    '예시 결과',
  ],
  ja: [
    '一文話してみましょう',
    'ショートカットで開始し、話し終えたらフローティングカプセルの ✓ を押してください。',
    '明日の会議を三時、いや三時半に変更してください。',
    'ショートカットの登録に失敗しました。権限設定でアクセシビリティと入力監視を確認してください。',
    '話し終えると、ここにテキストが表示されます。',
    '練習ウィンドウ',
    '入力待ち',
    '出力例',
  ],
  fr: [
    'Essayez une phrase',
    'Démarrez avec votre raccourci. Terminez avec ✓ dans la capsule flottante.',
    'Déplacez la réunion de demain à trois heures, non, à trois heures et demie.',
    'Échec du raccourci. Vérifiez les autorisations d’accessibilité et de surveillance des entrées.',
    'Votre texte apparaît ici lorsque vous avez terminé.',
    'Fenêtre d’essai',
    'En attente de saisie',
    'Exemple de résultat',
  ],
  de: [
    'Probieren Sie einen Satz',
    'Starten Sie mit Ihrem Kürzel. Beenden Sie mit ✓ in der schwebenden Kapsel.',
    'Verschiebe das Treffen morgen auf drei, nein, auf halb vier.',
    'Kürzel konnte nicht registriert werden. Prüfen Sie Bedienungshilfen und Eingabeüberwachung.',
    'Ihr Text erscheint hier, wenn Sie fertig sind.',
    'Übungsfenster',
    'Bereit zur Eingabe',
    'Beispielausgabe',
  ],
  es: [
    'Prueba una frase',
    'Inicia con tu atajo. Termina con ✓ en la cápsula flotante.',
    'Cambia la reunión de mañana a las tres, no, a las tres y media.',
    'No se pudo registrar el atajo. Comprueba los permisos de accesibilidad y supervisión de entrada.',
    'Tu texto aparecerá aquí cuando termines.',
    'Ventana de práctica',
    'Esperando entrada',
    'Resultado de ejemplo',
  ],
  pt: [
    'Experimente uma frase',
    'Comece com o atalho. Termine com ✓ na cápsula flutuante.',
    'Mude a reunião de amanhã para as três, não, para as três e meia.',
    'Falha ao registrar o atalho. Verifique as permissões de acessibilidade e monitoramento de entrada.',
    'Seu texto aparece aqui quando terminar.',
    'Janela de prática',
    'Aguardando entrada',
    'Resultado de exemplo',
  ],
  ru: [
    'Попробуйте одну фразу',
    'Начните сочетанием клавиш. Завершите нажатием ✓ в плавающей капсуле.',
    'Перенеси завтрашнюю встречу на три, нет, на половину четвёртого.',
    'Не удалось зарегистрировать сочетание клавиш. Проверьте разрешения универсального доступа и мониторинга ввода.',
    'Когда вы закончите, здесь появится текст.',
    'Окно практики',
    'Ожидание ввода',
    'Пример результата',
  ],
  it: [
    'Prova una frase',
    'Inizia con la scorciatoia. Termina con ✓ nella capsula mobile.',
    'Sposta la riunione di domani alle tre, anzi alle tre e mezza.',
    'Registrazione della scorciatoia non riuscita. Controlla accessibilità e monitoraggio degli input.',
    'Il testo apparirà qui quando avrai finito.',
    'Finestra di prova',
    'In attesa di input',
    'Risultato di esempio',
  ],
}

const modeSentences: Record<string, { askSentence: string; translateSentence: string }> = {
  en: {
    askSentence: 'How can I prepare for tomorrow’s meeting?',
    translateSentence: 'Please send me the meeting notes tomorrow.',
  },
  zh: {
    askSentence: '明天开会前，我应该准备些什么？',
    translateSentence: '请明天把会议记录发给我。',
  },
  ko: {
    askSentence: '내일 회의를 위해 무엇을 준비하면 좋을까요?',
    translateSentence: '내일 회의록을 보내 주세요.',
  },
  ja: {
    askSentence: '明日の会議に向けて何を準備すればよいですか？',
    translateSentence: '明日、議事録を送ってください。',
  },
  fr: {
    askSentence: 'Comment puis-je préparer la réunion de demain ?',
    translateSentence: 'Veuillez m’envoyer le compte rendu de la réunion demain.',
  },
  de: {
    askSentence: 'Wie kann ich mich auf das Treffen morgen vorbereiten?',
    translateSentence: 'Bitte schick mir morgen die Besprechungsnotizen.',
  },
  es: {
    askSentence: '¿Cómo puedo prepararme para la reunión de mañana?',
    translateSentence: 'Envíame las notas de la reunión mañana, por favor.',
  },
  pt: {
    askSentence: 'Como posso me preparar para a reunião de amanhã?',
    translateSentence: 'Envie-me as notas da reunião amanhã, por favor.',
  },
  ru: {
    askSentence: 'Как мне подготовиться к завтрашней встрече?',
    translateSentence: 'Пожалуйста, пришли мне завтра протокол встречи.',
  },
  it: {
    askSentence: 'Come posso prepararmi per la riunione di domani?',
    translateSentence: 'Mandami gli appunti della riunione domani, per favore.',
  },
}

export const onboardingPracticeMessages: Record<
  string,
  Record<(typeof keys)[number] | 'askSentence' | 'translateSentence', string>
> = Object.fromEntries(
  Object.entries(values).map(([language, translations]) => [
    language,
    {
      ...(Object.fromEntries(keys.map((key, index) => [key, translations[index]])) as Record<
        (typeof keys)[number],
        string
      >),
      ...modeSentences[language],
    },
  ]),
)
