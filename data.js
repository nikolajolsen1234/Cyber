// Indhold til missioner og spil. Alle logs, navne og adresser er opdigtede; IP'er er fra dokumentationsområder.
const p2 = n => String(n).padStart(2, '0');
const authLog = () => {
  const o = [];
  for (let i = 0; i < 14; i++) o.push(`Dec 30 2${i % 4}:${p2(i * 4)}:11 srv1 sshd: Accepted publickey for anna from 10.0.0.${20 + i % 5}`);
  o.push('Dec 31 01:14:02 srv1 sshd: Failed password for mikkel from 10.0.0.22');
  o.push('Dec 31 01:14:09 srv1 sshd: Accepted password for mikkel from 10.0.0.22');
  const u = ['root', 'admin', 'test', 'backup'];
  for (let i = 0; i < 37; i++) o.push(`Dec 31 03:0${Math.floor(i / 5)}:${p2(i * 7 % 60)} srv1 sshd: Failed password for ${u[i % 4]} from 203.0.113.77`);
  o.push('Dec 31 03:08:41 srv1 sshd: Accepted password for backup from 203.0.113.77');
  o.push('Dec 31 07:55:10 srv1 sshd: Accepted publickey for anna from 10.0.0.21');
  return o.join('\n');
};
const H = '/home/nik/';
const MISSIONS = [
  { id: 'skjult', t: 'Den skjulte fil', s: 'ls og cat', q: 'Nogen har gemt et kodeord i din mappe. Find det.',
    fs: () => ({ [H + 'noter.txt']: 'Husk mælk.', [H + 'billeder/ferie.txt']: 'Anholt 2026', [H + '.hemmelig']: 'kodeord: nordstjernen' }),
    a: ['nordstjernen'], h: ['Filer der starter med punktum er skjulte.', 'Prøv ls -a', 'Prøv cat .hemmelig'],
    w: 'ls -a viser skjulte filer. Angribere gemmer tit ting i filer, der starter med punktum.' },
  { id: 'nat', t: 'Nattens gæst', s: 'grep i en login-log', q: 'Nogen brød ind på serveren omkring kl. 03. Hvilken bruger kom de ind som?',
    fs: () => ({ [H + 'auth.log']: authLog() }), a: ['backup'],
    h: ['Et login der lykkes, indeholder ordet Accepted.', 'Prøv grep Accepted auth.log', 'Kig efter en IP, der ikke starter med 10.'],
    w: 'Mange fejl og så et Accepted fra samme fremmede IP er det klassiske tegn på et gættet kodeord.' },
  { id: 'tael', t: 'Tæl angrebet', s: 'Kæd kommandoer med |', q: 'Hvor mange fejlede forsøg kom der fra 203.0.113.77?',
    fs: () => ({ [H + 'auth.log']: authLog() }), a: ['37'],
    h: ['Du skal finde linjer med både Failed og IP-adressen.', 'grep kan kædes: grep Failed auth.log | grep 203.0.113.77', 'Sæt | wc -l bagpå for at tælle.'],
    w: 'Røret | sender resultatet videre til næste kommando. Sådan graver man i store logs.' },
  { id: 'port', t: 'Bagdøren', s: 'Åbne porte med ss', q: 'Et program lytter på en port, det ikke burde. Hvilket portnummer?',
    fs: () => ({ [H + 'tilladt.txt']: 'Tilladte porte på serveren: 22 (sshd), 53 (dnsmasq), 443 (nginx)' }),
    x: { ss: () => 'State   Local Address:Port   Process\nLISTEN  0.0.0.0:22           sshd\nLISTEN  127.0.0.1:53         dnsmasq\nLISTEN  0.0.0.0:443          nginx\nLISTEN  0.0.0.0:4444         .cache-upd' },
    a: ['4444'], h: ['ss viser, hvad der lytter på maskinen.', 'Prøv ss og sammenlign med cat tilladt.txt', 'Et program med punktum først i navnet vil ikke opdages.'],
    w: 'At kende det normale er halvdelen af jobbet. Alt, der ikke står på listen, skal forklares.' },
  { id: 'rettighed', t: 'Den åbne dør', s: 'Rettigheder med ls -l', q: 'Et script kører som root, men alle må ændre i det. Hvad hedder filen?',
    fs: () => ({ [H + 'scripts/backup.sh']: { c: '#!/bin/bash\ntar czf /backup/data.tgz /srv', p: '-rwxr-xr-x', o: 'root' }, [H + 'scripts/ryd-op.sh']: { c: '#!/bin/bash\nfind /tmp -mtime +7 -delete', p: '-rwxrwxrwx', o: 'root' }, [H + 'scripts/rapport.sh']: { c: '#!/bin/bash\ndf -h', p: '-rwxr--r--', o: 'nik' } }),
    a: ['ryd-op.sh', 'scripts/ryd-op.sh', 'ryd-op'], h: ['Gå ind i mappen med cd scripts', 'ls -l viser rettigheder. De sidste tre tegn gælder alle andre.', 'Kig efter et w næstsidst: rwx til alle.'],
    w: 'Kan alle skrive i en fil, som root kører, kan alle blive root. Det hedder privilege escalation.' },
  { id: 'mail', t: 'Hvem sendte mailen?', s: 'Læs en mail-header', q: 'Mailen siger, den er fra chefen. Hvilket domæne kom den i virkeligheden fra?',
    fs: () => ({ [H + 'mail.txt']: 'From: "Mette Holm, direktør" <mette@nordhavn-it.example>\nReply-To: mette.holm@hurtigpost.example\nReturn-Path: <bounce@billig-udsendelse.example>\nReceived: from mx3.billig-udsendelse.example (198.51.100.23)\nAuthentication-Results: spf=fail dkim=none dmarc=fail\nSubject: Haster: betal faktura inden kl. 12\n\nHej, kan du klare det her nu? Jeg sidder i møde.' }),
    a: ['billig-udsendelse.example', 'mx3.billig-udsendelse.example'], h: ['Læs hele mailen med cat mail.txt', 'From kan enhver skrive. Received er sat af modtagerens server.', 'Kig på Received-linjen.'],
    w: 'From er bare tekst. Received og SPF, DKIM og DMARC afslører, om afsenderen er ægte.' },
  { id: 'web', t: 'Hul i hjemmesiden', s: 'Angreb i en web-log', q: 'En IP prøver at snyde databasen bag hjemmesiden. Hvilken IP?',
    fs: () => { const o = []; const s = ['/', '/om', '/kontakt', '/produkter?id=4', '/billeder/logo.png', '/produkter?id=12']; for (let i = 0; i < 40; i++) o.push(`192.0.2.${10 + i % 9} GET ${s[i % 6]} 200`); o.splice(23, 0, "198.51.100.8 GET /produkter?id=4'+OR+'1'='1 500"); o.splice(31, 0, "198.51.100.8 GET /produkter?id=4+UNION+SELECT+navn,kode+FROM+brugere 403"); return { [H + 'access.log']: o.join('\n') }; },
    a: ['198.51.100.8'], h: ['Databaser taler SQL. Angrebet indeholder tit ord som SELECT eller UNION.', 'Prøv grep -i select access.log', 'IP-adressen står først på linjen.'],
    w: 'Det hedder SQL injection: databasekommandoer smuglet ind i en adresse. Status 403 betyder, at forsøget blev blokeret.' },
  { id: 'dns', t: 'Data ud ad bagdøren', s: 'Tæl og sortér', q: 'En maskine smugler data ud via DNS. Hvilken intern IP er det?',
    fs: () => { const o = [], d = ['dr.dk', 'google.com', 'ubuntu.com', 'dmi.dk']; for (let i = 0; i < 30; i++) o.push(`10.0.0.${11 + i % 6} A ${d[i % 4]}`); for (let i = 0; i < 18; i++) o.splice(i * 2 + 3, 0, `10.0.0.48 TXT ${(i * 7919 + 104729).toString(36)}${(i * 15485863 + 982451).toString(36)}.sync-cdn.example`); return { [H + 'dns.log']: o.join('\n') }; },
    a: ['10.0.0.48'], h: ['Normale opslag er korte. Kig efter lange, mærkelige navne.', 'Prøv grep TXT dns.log', 'Tæl med grep TXT dns.log | wc -l og se, hvem der spørger.'],
    w: 'Data klippes i stykker og gemmes i DNS-navne, fordi næsten alle firewalls lader DNS passere.' },
  { id: 'gps', t: 'Skibet der hoppede', s: 'GPS-spoofing til søs', q: 'Skibets GPS er blevet narret. Hvad var klokken ved den første falske position? (tt:mm)',
    fs: () => { const o = ['tid    bredde   længde   fart']; for (let i = 0; i < 24; i++) { const f = i >= 14 && i < 20; o.push(`${p2(2 + Math.floor((i * 5) / 60))}:${p2((i * 5) % 60)}  ${f ? '59.' + (9311 + i) : '55.' + (4100 + i * 61)}  ${f ? '30.' + (2140 + i) : '15.' + (1200 + i * 83)}  ${f ? '0.0' : '12.' + (i % 5)}`); } return { [H + 'position.log']: o.join('\n') }; },
    a: ['03:10', '3:10', '03.10'], h: ['Se loggen med cat position.log', 'Et skib kan ikke flytte sig 500 km på fem minutter.', 'Find første linje, hvor bredden springer fra 55 til 59.'],
    w: 'Spoofing giver falske positioner, jamming fjerner signalet helt. Derfor krydstjekker man GPS med radar og søkort.' }
];

// x:1 = fup
const PHISH = [
  { k: 'SMS', f: 'PostNord', b: 'Din pakke afventer told på 19 kr. Betal inden 24 timer: postnord-levering.info/betal', x: 1, w: 'Adressen er ikke postnord.dk, og der er tidspres på et lille beløb. Målet er dit kortnummer.' },
  { k: 'Mail', f: 'noreply@github.com', b: 'A new SSH key was added to your account. If this was not you, go to your account settings on github.com to remove it.', x: 0, w: 'Domænet er rigtigt, og den beder dig selv gå til siden. Gør det altid sådan, for en afsender kan forfalskes.' },
  { k: 'Mail', f: 'IT-support <it@firma-helpdesk.example>', b: 'Din mailboks er 98 % fuld. Bekræft dit kodeord her inden kl. 16 for ikke at miste mails.', x: 1, w: 'Ægte IT beder aldrig om dit kodeord, og domænet er ikke firmaets eget.' },
  { k: 'SMS', f: 'Ukendt nummer', b: 'Hej far, jeg har tabt min telefon i vandet. Det her er mit nye nummer. Kan du overføre 4.500 kr. til en regning i dag?', x: 1, w: 'Klassisk familiesvindel. Ring til personens gamle nummer, før du gør noget.' },
  { k: 'Mail', f: 'DSB <noreply@dsb.dk>', b: 'Kvittering for dit køb: Odense til Fredericia, 1 voksen. Billetten ligger i din app.', x: 0, w: 'Ingen handling, intet pres, intet link. En kvittering for noget, du selv har købt, er normal.' },
  { k: 'Mail', f: 'Microsoft <security@micros0ft-login.example>', b: 'Usædvanligt login fra Rusland. Klik her for at sikre din konto med det samme.', x: 1, w: 'Læg mærke til nullet i micros0ft. Frygt plus et link er opskriften på phishing.' },
  { k: 'Telefon', f: '"Banken" ringer', b: 'Vi kan se et angreb på din konto lige nu. Flyt dine penge til en sikker konto, så hjælper jeg dig igennem det.', x: 1, w: 'Der findes ingen sikker konto. Læg på og ring selv til banken.' },
  { k: 'Mail', f: 'Apple <no_reply@email.apple.com>', b: 'Dit abonnement på iCloud+ fornyes 14. januar. Du kan administrere det i Indstillinger på din iPhone.', x: 0, w: 'Underdomæne af apple.com, og den sender dig til Indstillinger i stedet for et link.' },
  { k: 'QR-kode', f: 'Klistermærke på parkeringsautomat', b: 'Scan og betal hurtigt: p-betaling-kbh.example', x: 1, w: 'Klistermærker sættes oven på den rigtige kode. Det hedder quishing. Brug appen i stedet.' },
  { k: 'Link', f: 'I en mail fra "Netflix"', b: 'https://netflix.com.konto-opdatering.example/login', x: 1, w: 'Læs domænet bagfra. Det ægte domæne her er konto-opdatering.example. netflix.com er bare pynt foran.' },
  { k: 'Link', f: 'I en mail fra borger.dk', b: 'https://www.borger.dk/post', x: 0, w: 'Domænet lige før første skråstreg er borger.dk. Det er den del, der tæller.' },
  { k: 'MitID', f: 'Godkendelse på din telefon', b: 'Du får en anmodning om at godkende et login, men du er ikke i gang med at logge ind noget sted.', x: 1, w: 'En, der har dit bruger-ID, prøver at komme ind. Afvis, og swipe aldrig af vane.' },
  { k: 'Mail', f: 'Chefen <direktor.larsen@hurtigpost.example>', b: 'Er du ved computeren? Køb fem gavekort til 1.000 kr. og send mig koderne. Det skal være en overraskelse.', x: 1, w: 'Direktørsvindel. Privat adresse, hemmeligholdelse og gavekort, som ikke kan spores.' },
  { k: 'SMS', f: 'Tandlægen', b: 'Påmindelse: Du har tid tirsdag kl. 10.15. Ring til os, hvis du ikke kan komme.', x: 0, w: 'Intet link og ingen betaling. Passer den med din kalender, er den god nok.' },
  { k: 'Mail', f: 'LinkedIn-rekruttering <hr@global-talent.example>', b: 'Vi elsker din profil! Løn 85.000 kr. Åbn vedhæftet kontrakt.zip og slå makroer til.', x: 1, w: 'Makroer og zip-filer er en kendt vej til malware. Falske job bruges også af statslige hackere.' },
  { k: 'Mail', f: 'Google <no-reply@accounts.google.com>', b: 'Ny enhed har logget ind: iPhone, Odense. Var det dig, behøver du ikke gøre noget.', x: 0, w: 'Rigtigt domæne og intet pres. Er du i tvivl, så åbn selv din Google-konto og tjek enheder.' },
  { k: 'USB', f: 'Fundet på parkeringspladsen', b: 'En USB-nøgle med mærkatet "Lønninger 2027 fortroligt".', x: 1, w: 'Nysgerrighed er våbnet. Aflevér den til IT, og sæt den aldrig i.' },
  { k: 'Mail', f: 'SKAT <tilbagebetaling@skat-refusion.example>', b: 'Du har 2.847 kr. til gode. Indtast dit kortnummer for at få pengene udbetalt.', x: 1, w: 'Skat udbetaler til din NemKonto og beder aldrig om kortnummer.' },
  { k: 'Pop-up', f: 'I browseren', b: 'ADVARSEL! 5 virus fundet. Ring til Microsoft nu på 70 XX XX XX.', x: 1, w: 'En hjemmeside kan ikke scanne din computer. Luk fanen, og ring aldrig.' },
  { k: 'Mail', f: 'Kollega fra dit eget firma', b: 'Her er referatet fra mødet i dag. Det ligger på vores fællesdrev i projektmappen, som sædvanlig.', x: 0, w: 'Du kender konteksten, og du finder selv filen. Intet login og intet pres.' },
  { k: 'Link', f: 'I en SMS', b: 'https://xn--pple-43d.example/login', x: 1, w: 'xn-- betyder specialtegn i domænet. Et russisk а kan ligne et latinsk a på en prik.' },
  { k: 'Facebook', f: 'Ven på Messenger', b: 'Er det dig i den her video?? 😱 video-klip.example/9f3', x: 1, w: 'Vennens konto er sikkert hacket. Skriv til vennen et andet sted.' },
  { k: 'Mail', f: 'Hotellet, du har booket <besked@hotel-bekraeft.example>', b: 'Dit kort blev afvist. Opdatér det inden 6 timer, ellers annulleres dit ophold.', x: 1, w: 'Hackede hoteller giver svindlere ægte bookingdata. Log selv ind på bookingsiden og tjek.' },
  { k: 'App', f: 'Lommeregner Pro', b: 'Appen beder om adgang til kontakter, beskeder og mikrofon.', x: 1, w: 'En lommeregner skal ikke bruge noget af det. Mindste privilegier gælder også apps.' },
  { k: 'Mail', f: 'Din egen bank', b: 'Der er en ny besked til dig i netbanken. Log ind, som du plejer, for at læse den.', x: 0, w: 'Intet link og ingen data. Du går selv ind ad den vej, du kender.' },
  { k: 'Wifi', f: 'I lufthavnen', b: 'Netværket "Airport_Free_WiFi_2" beder dig logge ind med din Google-kode for at komme på.', x: 1, w: 'Alle kan oprette et netværk med det navn. Det hedder evil twin.' },
  { k: 'Mail', f: 'Leverandør <faktura@nordisk-papir.example>', b: 'Vi har skiftet bank. Betal fremover til det nye kontonummer nedenfor.', x: 1, w: 'Fakturasvindel. Ring til leverandøren på et nummer, du havde i forvejen.' },
  { k: 'Notifikation', f: 'App Store', b: 'Der er opdateringer klar til 4 apps.', x: 0, w: 'Helt normal. Opdateringer lukker sikkerhedshuller, så tag dem hurtigt.' },
  { k: 'Terminal', f: 'En hjemmeside med "bevis at du er et menneske"', b: 'Tryk Windows+R, indsæt den kopierede tekst, og tryk Enter.', x: 1, w: 'Det hedder ClickFix. Du kører selv angriberens kommando. En ægte test beder aldrig om det.' },
  { k: 'Mail', f: 'Forening, du er medlem af', b: 'Generalforsamling 4. februar kl. 19 i klubhuset. Dagsordenen er på hjemmesiden.', x: 0, w: 'Forventet afsender, intet pres og ingen data. God nok.' }
];

const pick = (r, a) => a[Math.floor(r() * a.length)];
const NORMAL = {
  ssh: r => pick(r, [`Accepted publickey for anna from 10.0.0.${20 + Math.floor(r() * 9)}`, `Accepted publickey for deploy from 10.0.0.${5 + Math.floor(r() * 4)}`, `session closed for user ${pick(r, ['anna', 'mikkel', 'deploy'])}`, `Accepted password for mikkel from 10.0.0.${20 + Math.floor(r() * 9)}`]),
  web: r => `192.0.2.${10 + Math.floor(r() * 60)} GET ${pick(r, ['/', '/om', '/produkter?id=7', '/kontakt', '/logo.png', '/nyheder?side=2', '/login'])} 200`,
  win: r => pick(r, ['chrome.exe startet af anna', 'Windows Update: opdatering installeret', 'outlook.exe startet af mikkel', 'Login OK: anna', 'Print Spooler startet', 'excel.exe startet af anna', 'Defender: scanning uden fund']),
  dns: r => `10.0.0.${11 + Math.floor(r() * 20)} slår op: ${pick(r, ['dr.dk', 'dmi.dk', 'google.com', 'apple.com', 'ubuntu.com', 'github.com', 'yr.no'])}`,
  fw: r => `TILLAD 10.0.0.${11 + Math.floor(r() * 20)} → 192.0.2.${5 + Math.floor(r() * 9)} port ${pick(r, [443, 443, 53, 80])}`
};
const hx = (r, n) => Array.from({ length: n }, () => '0123456789abcdef'[Math.floor(r() * 16)]).join('');
const ATTACKS = [
  { t: 'ssh', n: 'Login-log', h: 3, l: r => `Accepted password for backup from 203.0.113.${10 + Math.floor(r() * 80)}`, c: 'fremmed login', w: 'Alle andre kommer fra 10.0.0.x. En ekstern IP kl. 3 om natten på en servicekonto er et rødt flag.' },
  { t: 'ssh', n: 'Login-log', l: r => `Failed password for root from 198.51.100.${10 + Math.floor(r() * 80)} (412 forsøg)`, c: 'brute force', w: '412 forsøg er en maskine, der gætter. Løsning: nøgler i stedet for kodeord, og spær IP’en.' },
  { t: 'ssh', n: 'Login-log', l: () => 'new user: name=svc-tmp, uid=0, shell=/bin/bash', c: 'skjult root-bruger', w: 'uid 0 er root. En ny konto med det nummer er en bagdør.' },
  { t: 'web', n: 'Web-log', l: r => `198.51.100.${10 + Math.floor(r() * 80)} GET /produkter?id=7'+OR+'1'='1 500`, c: 'SQL injection', w: 'Der er databasekode i adressen. Citationstegn og OR hører ikke hjemme i et id.' },
  { t: 'web', n: 'Web-log', l: r => `203.0.113.${10 + Math.floor(r() * 80)} GET /hent?fil=../../../../etc/passwd 403`, c: 'path traversal', w: '../ går en mappe op. Angriberen prøver at kravle ud og læse systemfiler.' },
  { t: 'web', n: 'Web-log', l: r => `203.0.113.${10 + Math.floor(r() * 80)} GET /wp-login.php.bak 404 (scanner)`, c: 'scanning', w: 'Nogen leder efter glemte backupfiler, som kan indeholde kodeord.' },
  { t: 'win', n: 'Windows-log', l: r => `winword.exe startede powershell.exe -enc ${hx(r, 14)}…`, c: 'skadeligt dokument', w: 'Word har ingen grund til at starte PowerShell. -enc skjuler, hvad kommandoen gør.' },
  { t: 'win', n: 'Windows-log', l: () => 'vssadmin.exe delete shadows /all', c: 'ransomware på vej', w: 'Skyggekopier er Windows’ egen backup. Ransomware sletter dem lige før krypteringen.' },
  { t: 'win', n: 'Windows-log', l: () => 'Sikkerhedsloggen blev ryddet af admin2', c: 'slettede spor', w: 'Næsten ingen rydder loggen til daglig. Det gør en, der vil skjule noget.' },
  { t: 'dns', n: 'DNS-log', l: r => `10.0.0.48 slår op: ${hx(r, 28)}.sync-cdn.example`, c: 'data ud via DNS', w: 'Det lange, tilfældige navn er data i forklædning. Det hedder DNS-tunneling.' },
  { t: 'dns', n: 'DNS-log', l: () => '10.0.0.31 slår op: rnicrosoft-login.example', c: 'look-alike-domæne', w: 'r og n ligner et m. En medarbejder er på vej ind på en falsk login-side.' },
  { t: 'fw', n: 'Firewall', l: r => `BLOKÉR 198.51.100.${10 + Math.floor(r() * 80)} → 192.0.2.5 port 21,22,23,25,80,135,445`, c: 'port-scanning', w: 'Én IP banker på mange porte på én gang for at finde en åben dør.' },
  { t: 'fw', n: 'Firewall', h: 2, l: r => `TILLAD 10.0.0.17 → 203.0.113.${10 + Math.floor(r() * 80)} port 443 (48 GB ud)`, c: 'datatyveri', w: 'Port 443 ser normal ud, men 48 GB ud af huset om natten gør ikke.' },
  { t: 'fw', n: 'Firewall', l: r => `TILLAD 203.0.113.${10 + Math.floor(r() * 80)} → 192.0.2.9 port 3389`, c: 'åbent fjernskrivebord', w: '3389 er RDP. Den må aldrig stå åben mod internettet, for det er en yndet vej ind for ransomware.' }
];
