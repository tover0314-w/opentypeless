const families = [
  'email',
  'work_chat',
  'personal_chat',
  'document',
  'project_management',
  'developer_collaboration',
  'prompt_or_code',
  'support',
  'social',
]

const samples: Record<string, [string, string][]> = {
  en: [
    [
      'Alex, um, I reviewed the plan. Looks fine. I still need to check the budget, so I will reply by Friday.',
      'Alex, I reviewed the plan and the direction looks good.\n\nI still need to confirm the budget. I will reply by Friday.',
    ],
    [
      'The login button, um, does nothing. First check the event binding. Also do not change the UI or refactor other modules.',
      'The login button does not respond. First check the event binding.\n\nScope: do not change the UI or refactor other modules.',
    ],
    [
      'I will, I will arrive around six. Um, order first, do not wait, do not wait for me.',
      'I will arrive around six. Order first; do not wait for me.',
    ],
    [
      'For login, first keep email login. Second, no phone login this time. Third, add the missing error messages.',
      'Login decisions:\n1. Keep email login.\n2. Do not add phone login this time.\n3. Add the missing error messages.',
    ],
    [
      'The login button does nothing. Fix the click event. To check it, clicking should open login. Do not change the UI.',
      'Issue: login button does not respond.\nScope: fix the click event without changing the UI.\nAcceptance: clicking opens the login page.',
    ],
    [
      'Here user can be null, um, so reading user.name fails. Check for null first and leave the other logic alone.',
      'Issue: user may be null, so reading user.name can fail.\nSuggestion: add a null check and preserve other logic.',
    ],
    [
      'Fix the login button. First check the binding. Do not change styles or refactor. Then run the related tests.',
      'Goal: fix the unresponsive login button.\nCheck: event binding.\nConstraints: no style changes or refactoring.\nVerification: run related tests.',
    ],
    [
      'We got the issue, um, still checking it. Send the error screenshot and app version. We will update you when we know more.',
      'We received the issue and are investigating.\n\nPlease send the error screenshot and app version. We will update you when we have more information.',
    ],
    [
      'Finally, finally finished the new version. The shortcut issue is fixed. Um, next I will ask a few friends to try it.',
      'The new version is finished, including the shortcut fix.\n\nNext I will ask a few friends to try it.',
    ],
  ],
  ja: [
    [
      '田中さん、えっと、計画を確認しました。方向は問題ないです。予算はまだ確認が必要で、金曜までに返事します。',
      '田中さん、計画を確認しました。方向に問題はありません。\n\n予算を確認し、金曜までに返事します。',
    ],
    [
      'ログインボタンが、えっと、反応しません。まずイベントを確認して。画面は変えないで、他の部分も作り直さないで。',
      'ログインボタンが反応しません。まずイベントの登録を確認してください。\n\n範囲：画面変更や他の部分の再構成はしない。',
    ],
    [
      '六時、六時ごろ着きます。えっと、先に注文して、待たないで、待たないで。',
      '六時ごろ着きます。先に注文して、待たないでください。',
    ],
    [
      'ログインについて、一つ目はメールを残す。二つ目は今回は電話番号をやらない。三つ目はエラー表示を補う。',
      'ログインの方針：\n1. メールログインを残す。\n2. 今回は電話番号ログインを追加しない。\n3. エラー表示を補う。',
    ],
    [
      'ログインボタンが動かない。クリックを直して。確認はログイン画面に進むこと。見た目は変えない。',
      '問題：ログインボタンが反応しない。\n範囲：見た目を変えずクリック処理を修正する。\n確認：ログイン画面に進めること。',
    ],
    [
      'ここで user が空かも。えっと、user.name を読むと失敗する。まず空を確認して、ほかの処理は変えないで。',
      '問題：user が null の場合、user.name の読み取りに失敗する。\n提案：null を確認し、ほかの処理は維持する。',
    ],
    [
      'ログインボタンを直して。まずイベントを確認。見た目は変えず、再構成もしない。最後に関連テストを実行して。',
      '目標：反応しないログインボタンを修正する。\n調査：イベント登録。\n制約：見た目変更・再構成なし。\n検証：関連テストを実行する。',
    ],
    [
      '問題は受け取りました。えっと、調査中です。エラー画像とアプリのバージョンを送ってください。進展したら知らせます。',
      '問題を受け取り、調査しています。\n\nエラー画像とアプリのバージョンをお送りください。進展があり次第お知らせします。',
    ],
    [
      'やっと、やっと新バージョンができました。ショートカットも直りました。次は友達に試してもらいます。',
      '新バージョンが完成し、ショートカットの問題も修正しました。\n\n次は友達に試してもらいます。',
    ],
  ],
  ko: [
    [
      '민수님, 음, 계획을 봤어요. 방향은 괜찮아요. 예산은 확인해야 해서 금요일까지 답할게요.',
      '민수님, 계획을 확인했으며 방향은 괜찮습니다.\n\n예산을 확인한 뒤 금요일까지 답하겠습니다.',
    ],
    [
      '로그인 버튼이, 음, 안 돼요. 먼저 이벤트 연결을 보세요. 화면은 바꾸지 말고 다른 모듈도 리팩터링하지 마세요.',
      '로그인 버튼이 반응하지 않습니다. 먼저 이벤트 연결을 확인하세요.\n\n범위: 화면 변경 및 다른 모듈 리팩터링은 하지 않습니다.',
    ],
    [
      '여섯 시, 여섯 시쯤 도착해. 음, 먼저 주문해. 기다리지 마, 기다리지 마.',
      '여섯 시쯤 도착해. 먼저 주문하고 기다리지 마.',
    ],
    [
      '로그인은 첫째 이메일을 유지하고 둘째 이번에는 전화번호를 안 하고 셋째 오류 안내를 보완해요.',
      '로그인 결정:\n1. 이메일 로그인을 유지합니다.\n2. 이번에는 전화번호 로그인을 추가하지 않습니다.\n3. 오류 안내를 보완합니다.',
    ],
    [
      '로그인 버튼이 안 돼요. 클릭 이벤트를 고쳐요. 누르면 로그인 화면으로 가면 돼요. 화면은 바꾸지 마세요.',
      '문제: 로그인 버튼이 반응하지 않습니다.\n범위: 화면 변경 없이 클릭 이벤트를 수정합니다.\n검증: 클릭하면 로그인 화면으로 이동합니다.',
    ],
    [
      '여기 user가 null일 수 있어요. 음, user.name을 읽으면 실패해요. 먼저 null을 확인하고 다른 로직은 그대로 둬요.',
      '문제: user가 null이면 user.name 읽기가 실패할 수 있습니다.\n제안: null 검사를 추가하고 다른 로직은 유지합니다.',
    ],
    [
      '로그인 버튼을 고쳐줘요. 이벤트부터 확인해요. 스타일을 바꾸거나 리팩터링하지 말고 관련 테스트를 실행해요.',
      '목표: 반응하지 않는 로그인 버튼 수정.\n확인: 이벤트 연결.\n제약: 스타일 변경 및 리팩터링 금지.\n검증: 관련 테스트 실행.',
    ],
    [
      '문제를 받았고, 음, 조사 중이에요. 오류 스크린샷과 앱 버전을 보내주세요. 진전이 있으면 알려드릴게요.',
      '문제를 접수하여 조사 중입니다.\n\n오류 스크린샷과 앱 버전을 보내주세요. 진전이 있으면 안내하겠습니다.',
    ],
    [
      '드디어, 드디어 새 버전을 완성했어요. 단축키 문제도 고쳤어요. 다음에는 친구들에게 테스트를 부탁할게요.',
      '새 버전을 완성하고 단축키 문제도 수정했습니다.\n\n다음에는 친구들에게 테스트를 부탁할 예정입니다.',
    ],
  ],
  fr: [
    [
      'Alex, euh, j’ai lu le plan. La direction me convient. Je dois vérifier le budget et je répondrai vendredi au plus tard.',
      'Alex, j’ai lu le plan et la direction me convient.\n\nJe dois encore confirmer le budget. Je répondrai vendredi au plus tard.',
    ],
    [
      'Le bouton de connexion, euh, ne répond pas. Vérifie l’événement. Ne change pas l’interface et ne refactorise pas les autres modules.',
      'Le bouton de connexion ne répond pas. Vérifie d’abord la liaison de l’événement.\n\nPérimètre : aucune modification de l’interface ni refactorisation des autres modules.',
    ],
    [
      'J’arrive, j’arrive vers six heures. Euh, commande avant, ne m’attends pas, ne m’attends pas.',
      'J’arrive vers six heures. Commande avant et ne m’attends pas.',
    ],
    [
      'Pour la connexion, un, garder l’e-mail. Deux, pas de téléphone cette fois. Trois, ajouter les messages d’erreur manquants.',
      'Décisions de connexion :\n1. Garder l’e-mail.\n2. Ne pas ajouter le téléphone cette fois.\n3. Ajouter les messages d’erreur manquants.',
    ],
    [
      'Le bouton ne marche pas. Répare le clic. Pour vérifier, il doit ouvrir la connexion. Ne change pas l’interface.',
      'Problème : le bouton de connexion ne répond pas.\nPérimètre : réparer le clic sans changer l’interface.\nValidation : le clic ouvre la page de connexion.',
    ],
    [
      'Ici user peut être null, euh, lire user.name échoue. Vérifie null et laisse le reste comme il est.',
      'Problème : user peut être null, ce qui fait échouer la lecture de user.name.\nSuggestion : vérifier null et conserver le reste de la logique.',
    ],
    [
      'Répare le bouton de connexion. Vérifie la liaison. Ne change pas le style, pas de refactorisation. Lance les tests concernés.',
      'Objectif : réparer le bouton de connexion.\nVérification : liaison de l’événement.\nContraintes : aucun changement de style ni refactorisation.\nValidation : lancer les tests concernés.',
    ],
    [
      'On a reçu le problème, euh, on cherche encore. Envoie une capture et la version de l’app. On te tiendra au courant.',
      'Nous avons reçu le problème et poursuivons l’analyse.\n\nMerci d’envoyer une capture de l’erreur et la version de l’application. Nous vous informerons des avancées.',
    ],
    [
      'Enfin, enfin la nouvelle version est finie. Le raccourci est réparé. Euh, je vais la faire essayer à des amis.',
      'La nouvelle version est terminée, avec la correction du raccourci.\n\nJe vais maintenant la faire essayer à des amis.',
    ],
  ],
  de: [
    [
      'Alex, äh, ich habe den Plan gelesen. Die Richtung passt. Das Budget muss ich noch prüfen. Bis Freitag antworte ich.',
      'Alex, ich habe den Plan gelesen. Die Richtung passt.\n\nIch muss das Budget noch prüfen und antworte bis Freitag.',
    ],
    [
      'Der Login-Knopf, äh, reagiert nicht. Prüfe zuerst das Event. Ändere die Oberfläche nicht und refaktoriere keine anderen Module.',
      'Der Login-Knopf reagiert nicht. Prüfe zuerst die Event-Bindung.\n\nUmfang: keine Änderungen an der Oberfläche oder anderen Modulen.',
    ],
    [
      'Ich komme, ich komme gegen sechs. Äh, bestell schon. Warte nicht, warte nicht auf mich.',
      'Ich komme gegen sechs. Bestell schon und warte nicht auf mich.',
    ],
    [
      'Zum Login: erstens E-Mail behalten, zweitens diesmal kein Telefon, drittens fehlende Fehlermeldungen ergänzen.',
      'Login-Entscheidungen:\n1. E-Mail-Login behalten.\n2. Diesmal keinen Telefon-Login ergänzen.\n3. Fehlende Fehlermeldungen ergänzen.',
    ],
    [
      'Der Login-Knopf geht nicht. Repariere den Klick. Zur Prüfung soll die Login-Seite aufgehen. Die Oberfläche nicht ändern.',
      'Problem: Login-Knopf reagiert nicht.\nUmfang: Klick reparieren, Oberfläche unverändert lassen.\nAbnahme: Klick öffnet die Login-Seite.',
    ],
    [
      'Hier kann user null sein, äh, user.name schlägt dann fehl. Prüfe null zuerst und lass den Rest gleich.',
      'Problem: user kann null sein, wodurch das Lesen von user.name fehlschlägt.\nVorschlag: null prüfen und übrige Logik beibehalten.',
    ],
    [
      'Repariere den Login-Knopf. Prüfe die Bindung. Keine Stiländerungen, kein Refactoring. Führe die passenden Tests aus.',
      'Ziel: Login-Knopf reparieren.\nPrüfung: Event-Bindung.\nGrenzen: keine Stiländerungen oder Refactoring.\nValidierung: passende Tests ausführen.',
    ],
    [
      'Wir haben das Problem, äh, untersuchen es noch. Schick den Screenshot und die App-Version. Wir melden uns bei Fortschritten.',
      'Wir haben das Problem erhalten und untersuchen es.\n\nBitte senden Sie einen Fehler-Screenshot und die App-Version. Wir informieren Sie über Fortschritte.',
    ],
    [
      'Endlich, endlich ist die neue Version fertig. Der Shortcut ist repariert. Jetzt sollen ein paar Freunde testen.',
      'Die neue Version ist fertig, einschließlich der Shortcut-Korrektur.\n\nAls Nächstes testen ein paar Freunde die Version.',
    ],
  ],
  es: [
    [
      'Alex, eh, revisé el plan. La dirección está bien. Falta confirmar el presupuesto. Te respondo antes del viernes.',
      'Alex, revisé el plan y la dirección está bien.\n\nFalta confirmar el presupuesto. Te responderé antes del viernes.',
    ],
    [
      'El botón de acceso, eh, no responde. Revisa el evento. No cambies la interfaz ni refactorices otros módulos.',
      'El botón de acceso no responde. Revisa primero la conexión del evento.\n\nAlcance: no cambiar la interfaz ni refactorizar otros módulos.',
    ],
    [
      'Llego, llego sobre las seis. Eh, pide antes. No me esperes, no me esperes.',
      'Llego sobre las seis. Pide antes y no me esperes.',
    ],
    [
      'Sobre el acceso: uno, mantener el correo. Dos, sin teléfono esta vez. Tres, añadir mensajes de error.',
      'Decisiones de acceso:\n1. Mantener el correo.\n2. No añadir teléfono esta vez.\n3. Añadir los mensajes de error.',
    ],
    [
      'El botón no funciona. Arregla el clic. Para verificar, debe abrir el acceso. No cambies la interfaz.',
      'Problema: el botón de acceso no responde.\nAlcance: arreglar el clic sin cambiar la interfaz.\nValidación: el clic abre la página de acceso.',
    ],
    [
      'Aquí user puede ser null, eh, leer user.name falla. Comprueba null y deja el resto igual.',
      'Problema: user puede ser null y fallar al leer user.name.\nSugerencia: comprobar null y conservar el resto de la lógica.',
    ],
    [
      'Arregla el botón de acceso. Revisa el evento. No cambies estilos ni refactorices. Ejecuta las pruebas relacionadas.',
      'Objetivo: arreglar el botón de acceso.\nRevisión: conexión del evento.\nLímites: sin cambios de estilo ni refactorización.\nValidación: ejecutar las pruebas relacionadas.',
    ],
    [
      'Recibimos el problema, eh, seguimos revisando. Manda una captura y la versión. Avisamos cuando haya avances.',
      'Recibimos el problema y seguimos investigando.\n\nEnvíanos una captura del error y la versión de la aplicación. Te avisaremos cuando haya avances.',
    ],
    [
      'Por fin, por fin terminé la versión. El atajo ya está arreglado. Ahora la probarán unos amigos.',
      'La nueva versión está terminada, incluida la corrección del atajo.\n\nAhora la probarán unos amigos.',
    ],
  ],
  pt: [
    [
      'Alex, é, vi o plano. A direção está boa. Preciso confirmar o orçamento. Respondo até sexta.',
      'Alex, revisei o plano e a direção está boa.\n\nPreciso confirmar o orçamento. Respondo até sexta-feira.',
    ],
    [
      'O botão de login, é, não responde. Confira o evento. Não mude a interface nem refatore outros módulos.',
      'O botão de login não responde. Confira primeiro a ligação do evento.\n\nEscopo: não alterar a interface nem refatorar outros módulos.',
    ],
    [
      'Chego, chego às seis. É, pede antes. Não me espera, não me espera.',
      'Chego por volta das seis. Pede antes e não me espera.',
    ],
    [
      'No login: primeiro manter e-mail, segundo sem telefone desta vez, terceiro completar as mensagens de erro.',
      'Decisões de login:\n1. Manter o e-mail.\n2. Não adicionar telefone desta vez.\n3. Completar as mensagens de erro.',
    ],
    [
      'O botão não funciona. Corrija o clique. Para testar, deve abrir o login. Não mude a interface.',
      'Problema: botão de login sem resposta.\nEscopo: corrigir o clique sem mudar a interface.\nValidação: o clique abre a página de login.',
    ],
    [
      'Aqui user pode ser null, é, ler user.name falha. Confira null e mantenha o resto.',
      'Problema: user pode ser null e causar falha ao ler user.name.\nSugestão: verificar null e manter a outra lógica.',
    ],
    [
      'Corrija o botão de login. Confira o evento. Não mude estilos nem refatore. Execute os testes relacionados.',
      'Objetivo: corrigir o botão de login.\nVerificação: ligação do evento.\nLimites: sem mudar estilos ou refatorar.\nValidação: executar os testes relacionados.',
    ],
    [
      'Recebemos o problema, é, ainda investigamos. Envie a captura e a versão do app. Avisaremos quando avançar.',
      'Recebemos o problema e estamos investigando.\n\nEnvie a captura do erro e a versão do aplicativo. Informaremos quando houver avanços.',
    ],
    [
      'Finalmente, finalmente terminei a versão. O atalho foi corrigido. Agora alguns amigos vão testar.',
      'A nova versão está pronta, incluindo a correção do atalho.\n\nAgora alguns amigos vão testar.',
    ],
  ],
  ru: [
    [
      'Алекс, э, я посмотрел план. Направление подходит. Бюджет надо проверить. Отвечу до пятницы.',
      'Алекс, я посмотрел план. Направление подходит.\n\nНужно проверить бюджет. Отвечу до пятницы.',
    ],
    [
      'Кнопка входа, э, не реагирует. Сначала проверь событие. Интерфейс не меняй и другие модули не переделывай.',
      'Кнопка входа не реагирует. Сначала проверь привязку события.\n\nГраницы: без изменений интерфейса и переработки других модулей.',
    ],
    [
      'Я приеду, приеду около шести. Э, заказывай раньше. Не жди, не жди меня.',
      'Приеду около шести. Заказывай раньше и не жди меня.',
    ],
    [
      'По входу: первое оставить почту, второе телефон сейчас не делать, третье добавить сообщения об ошибках.',
      'Решения по входу:\n1. Оставить вход по почте.\n2. Не добавлять телефон сейчас.\n3. Добавить сообщения об ошибках.',
    ],
    [
      'Кнопка не работает. Исправь нажатие. Для проверки должна открыться страница входа. Интерфейс не меняй.',
      'Проблема: кнопка входа не реагирует.\nОбласть: исправить нажатие без изменения интерфейса.\nПроверка: открывается страница входа.',
    ],
    [
      'Здесь user может быть null, э, чтение user.name падает. Проверь null, остальную логику не меняй.',
      'Проблема: user может быть null, и чтение user.name завершается ошибкой.\nПредложение: проверить null, сохранив остальную логику.',
    ],
    [
      'Исправь кнопку входа. Проверь событие. Стили не меняй, рефакторинг не делай. Запусти связанные тесты.',
      'Цель: исправить кнопку входа.\nПроверка: привязка события.\nОграничения: без изменения стилей и рефакторинга.\nВалидация: запустить связанные тесты.',
    ],
    [
      'Проблему получили, э, ещё проверяем. Пришлите снимок ошибки и версию приложения. Сообщим о продвижении.',
      'Мы получили проблему и продолжаем проверку.\n\nПришлите снимок ошибки и версию приложения. Сообщим о продвижении.',
    ],
    [
      'Наконец, наконец закончил версию. Сочетание клавиш исправлено. Теперь попрошу друзей проверить.',
      'Новая версия готова, включая исправление сочетания клавиш.\n\nТеперь попрошу друзей её проверить.',
    ],
  ],
  it: [
    [
      'Alex, eh, ho letto il piano. La direzione va bene. Devo confermare il budget. Rispondo entro venerdì.',
      'Alex, ho letto il piano e la direzione va bene.\n\nDevo confermare il budget. Risponderò entro venerdì.',
    ],
    [
      'Il pulsante di accesso, eh, non risponde. Controlla l’evento. Non cambiare l’interfaccia né rifattorizzare altri moduli.',
      'Il pulsante di accesso non risponde. Controlla prima il collegamento dell’evento.\n\nAmbito: nessuna modifica all’interfaccia o rifattorizzazione di altri moduli.',
    ],
    [
      'Arrivo, arrivo verso le sei. Eh, ordina prima. Non aspettarmi, non aspettarmi.',
      'Arrivo verso le sei. Ordina prima e non aspettarmi.',
    ],
    [
      'Per l’accesso: primo mantenere l’e-mail, secondo niente telefono ora, terzo aggiungere i messaggi di errore.',
      'Decisioni sull’accesso:\n1. Mantenere l’e-mail.\n2. Non aggiungere il telefono ora.\n3. Aggiungere i messaggi di errore.',
    ],
    [
      'Il pulsante non funziona. Correggi il clic. Per verificare deve aprire l’accesso. Non cambiare l’interfaccia.',
      'Problema: il pulsante di accesso non risponde.\nAmbito: correggere il clic senza modificare l’interfaccia.\nVerifica: il clic apre la pagina di accesso.',
    ],
    [
      'Qui user può essere null, eh, leggere user.name fallisce. Controlla null e lascia invariata la logica.',
      'Problema: user può essere null e causare un errore nella lettura di user.name.\nSuggerimento: controllare null e mantenere la logica restante.',
    ],
    [
      'Correggi il pulsante di accesso. Controlla l’evento. Niente stili o rifattorizzazione. Esegui i test relativi.',
      'Obiettivo: correggere il pulsante di accesso.\nControllo: collegamento dell’evento.\nVincoli: nessun cambio di stile o rifattorizzazione.\nVerifica: eseguire i test relativi.',
    ],
    [
      'Abbiamo ricevuto il problema, eh, stiamo verificando. Invia la schermata e la versione. Ti aggiorniamo quando sappiamo di più.',
      'Abbiamo ricevuto il problema e stiamo verificando.\n\nInvia la schermata dell’errore e la versione dell’applicazione. Ti aggiorneremo sui progressi.',
    ],
    [
      'Finalmente, finalmente ho finito la versione. La scorciatoia è corretta. Ora la farò provare ad alcuni amici.',
      'La nuova versione è pronta, inclusa la correzione della scorciatoia.\n\nOra la farò provare ad alcuni amici.',
    ],
  ],
}

export function localizedSceneReference(locale: string, family: string) {
  const language = locale.split('-')[0]
  const index = families.indexOf(family)
  const pair = (samples[language] ?? samples.en)[index]
  return pair ? { source: pair[0], output: pair[1] } : null
}
