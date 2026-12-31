const SQL = [
  "CREATE TABLE IF NOT EXISTS push_inscricoes(id INTEGER PRIMARY KEY AUTOINCREMENT,paciente_id INTEGER NOT NULL,endpoint TEXT NOT NULL UNIQUE,criado INTEGER,ultimo INTEGER)",
  "CREATE TABLE IF NOT EXISTS portal_avisos(id INTEGER PRIMARY KEY AUTOINCREMENT,paciente_id INTEGER NOT NULL,lead_id INTEGER,texto TEXT NOT NULL,criado INTEGER NOT NULL,entregue INTEGER DEFAULT 0)",
  "CREATE TABLE IF NOT EXISTS horarios(dia TEXT NOT NULL,hora TEXT NOT NULL,criado INTEGER,PRIMARY KEY(dia,hora))",
  "CREATE TABLE IF NOT EXISTS agenda_historico(id INTEGER PRIMARY KEY AUTOINCREMENT,lead_id INTEGER,quem TEXT,acao TEXT,detalhe TEXT,ts INTEGER)",
  "CREATE TABLE IF NOT EXISTS leads(id INTEGER PRIMARY KEY AUTOINCREMENT,criado INTEGER,nome TEXT,whatsapp TEXT,endereco TEXT,bairro TEXT,servico TEXT,turno TEXT,obs TEXT,status TEXT DEFAULT 'Novo',agendado TEXT DEFAULT '',notas TEXT DEFAULT '',pacote_id INTEGER,valor REAL DEFAULT 0)",
  "CREATE TABLE IF NOT EXISTS reviews(id INTEGER PRIMARY KEY AUTOINCREMENT,criado INTEGER,nota INTEGER,nome TEXT,atendimento TEXT,comentario TEXT,aprovada INTEGER DEFAULT 0)",
  "CREATE TABLE IF NOT EXISTS visitas(dia TEXT,uid TEXT,views INTEGER DEFAULT 0,wa INTEGER DEFAULT 0,PRIMARY KEY(dia,uid))",
  "CREATE TABLE IF NOT EXISTS mensagens(id INTEGER PRIMARY KEY AUTOINCREMENT,criado INTEGER,nome TEXT,contato TEXT,mensagem TEXT,lida INTEGER DEFAULT 0)",
  "CREATE TABLE IF NOT EXISTS config(k TEXT PRIMARY KEY,v TEXT)",
  "CREATE TABLE IF NOT EXISTS fichas_saude(paciente_id INTEGER PRIMARY KEY,dados TEXT NOT NULL DEFAULT '{}',aceite INTEGER DEFAULT 0,criado INTEGER,atualizado INTEGER)",
  "CREATE TABLE IF NOT EXISTS lista_espera(id INTEGER PRIMARY KEY AUTOINCREMENT,criado INTEGER,nome TEXT,whatsapp TEXT,servico TEXT DEFAULT '',turno TEXT DEFAULT '',bairro TEXT DEFAULT '',obs TEXT DEFAULT '',paciente_id INTEGER,status TEXT DEFAULT 'aguardando',avisado INTEGER DEFAULT 0,atualizado INTEGER)",
  "CREATE TABLE IF NOT EXISTS tentativas(ip TEXT,ts INTEGER)",
  "CREATE TABLE IF NOT EXISTS rate_events(ip TEXT,scope TEXT,ts INTEGER)",
  "CREATE INDEX IF NOT EXISTS idx_rate_events_lookup ON rate_events(ip,scope,ts)",
  "CREATE INDEX IF NOT EXISTS idx_tentativas_lookup ON tentativas(ip,ts)",
  "CREATE TABLE IF NOT EXISTS indicacoes(codigo TEXT PRIMARY KEY,nome TEXT,whatsapp TEXT,criado INTEGER)",
  "CREATE TABLE IF NOT EXISTS pacientes(id INTEGER PRIMARY KEY AUTOINCREMENT,criado INTEGER,nome TEXT,whatsapp TEXT,endereco TEXT,bairro TEXT,obs TEXT)",
  "CREATE TABLE IF NOT EXISTS pacotes(id INTEGER PRIMARY KEY AUTOINCREMENT,paciente_id INTEGER,criado INTEGER,nome TEXT,total INTEGER,valor REAL,ativo INTEGER DEFAULT 1,servico TEXT DEFAULT '')",
  "CREATE TABLE IF NOT EXISTS sessoes(id INTEGER PRIMARY KEY AUTOINCREMENT,paciente_id INTEGER,pacote_id INTEGER,data TEXT,servico TEXT,valor REAL,pago INTEGER DEFAULT 0,criado INTEGER,lead_id INTEGER)",
  "CREATE TABLE IF NOT EXISTS portal_convites(id INTEGER PRIMARY KEY AUTOINCREMENT,paciente_id INTEGER NOT NULL,token_hash TEXT NOT NULL UNIQUE,expira INTEGER NOT NULL,usado INTEGER DEFAULT 0,criado INTEGER NOT NULL)",
  "CREATE TABLE IF NOT EXISTS portal_contas(paciente_id INTEGER PRIMARY KEY,salt TEXT NOT NULL,senha_hash TEXT NOT NULL,criado INTEGER NOT NULL,alterado INTEGER NOT NULL)",
  "CREATE TABLE IF NOT EXISTS portal_sessoes(id INTEGER PRIMARY KEY AUTOINCREMENT,paciente_id INTEGER NOT NULL,token_hash TEXT NOT NULL UNIQUE,expira INTEGER NOT NULL,criado INTEGER NOT NULL)",
  "CREATE TABLE IF NOT EXISTS portal_rate(ip TEXT,acao TEXT,ts INTEGER)",
  "CREATE TABLE IF NOT EXISTS portal_eventos(id INTEGER PRIMARY KEY AUTOINCREMENT,paciente_id INTEGER NOT NULL,acao TEXT NOT NULL,criado INTEGER NOT NULL)",
  "CREATE TABLE IF NOT EXISTS lancamentos(id INTEGER PRIMARY KEY AUTOINCREMENT,paciente_id INTEGER NOT NULL,criado INTEGER NOT NULL,descricao TEXT NOT NULL,tipo TEXT NOT NULL,valor REAL NOT NULL,status TEXT NOT NULL DEFAULT 'pendente',pacote_id INTEGER,servico TEXT DEFAULT '',sessoes INTEGER DEFAULT 0,referencia TEXT UNIQUE,origem TEXT DEFAULT '',forma_pagamento TEXT DEFAULT '',atualizado INTEGER)",
  "CREATE INDEX IF NOT EXISTS idx_lancamentos_paciente ON lancamentos(paciente_id,criado DESC)",
  "CREATE TABLE IF NOT EXISTS comprovantes(id INTEGER PRIMARY KEY AUTOINCREMENT,lancamento_id INTEGER NOT NULL,paciente_id INTEGER NOT NULL,nome TEXT NOT NULL,mime TEXT NOT NULL,tamanho INTEGER NOT NULL,arquivo BLOB NOT NULL,enviado_por TEXT NOT NULL,criado INTEGER NOT NULL)",
  "CREATE INDEX IF NOT EXISTS idx_comprovantes_lancamento ON comprovantes(lancamento_id,criado DESC)",
  "CREATE TABLE IF NOT EXISTS pacote_historico(id INTEGER PRIMARY KEY AUTOINCREMENT,pacote_id INTEGER NOT NULL,quem TEXT,acao TEXT,detalhe TEXT,ts INTEGER)"
];
let initPromise = null;

/* ===== Registro numerado de mudanças do banco (V48) =====
   Cada mudança roda UMA vez e fica anotada na tabela "migracoes". Antes da V48, tudo isto rodava a cada
   início do servidor (mais de 70 comandos). Regras:
   - Só ACRESCENTAR (tabela, coluna, índice). Nunca apagar ou renomear o que já existe.
   - Nunca mudar uma migração que já foi publicada: crie a próxima (id seguinte).
   - Toda migração precisa poder rodar de novo sem estragar nada (IF NOT EXISTS, OR IGNORE...). */
const MIGRACOES = [
  {
    id: 1,
    nome: "Estrutura até a V47: tabelas, colunas, índices e ajustes antigos",
    rodar: async (db) => {
      await db.batch(SQL.map((s) => db.prepare(s)));
      for (const q of [
        "ALTER TABLE comprovantes ADD COLUMN arquivo_b64 TEXT DEFAULT ''",
        "ALTER TABLE leads ADD COLUMN origem TEXT DEFAULT ''",
        "ALTER TABLE leads ADD COLUMN aceite INTEGER DEFAULT 0",
        "ALTER TABLE leads ADD COLUMN ref TEXT DEFAULT ''",
        "ALTER TABLE visitas ADD COLUMN origem TEXT DEFAULT ''",
        "ALTER TABLE leads ADD COLUMN paciente_id INTEGER",
        "ALTER TABLE leads ADD COLUMN pacote_id INTEGER",
        "ALTER TABLE leads ADD COLUMN valor REAL DEFAULT 0",
        "ALTER TABLE sessoes ADD COLUMN lead_id INTEGER",
        "ALTER TABLE lancamentos ADD COLUMN forma_pagamento TEXT DEFAULT ''",
        "ALTER TABLE pacotes ADD COLUMN servico TEXT DEFAULT ''",
        "ALTER TABLE leads ADD COLUMN hdia TEXT DEFAULT ''",
        "ALTER TABLE leads ADD COLUMN hhora TEXT DEFAULT ''",
        "ALTER TABLE leads ADD COLUMN deslocamento REAL DEFAULT 0",
        "ALTER TABLE leads ADD COLUMN reserva_expira INTEGER DEFAULT 0",
        "ALTER TABLE leads ADD COLUMN lembrete INTEGER DEFAULT 0",
        "ALTER TABLE leads ADD COLUMN pac_item TEXT DEFAULT ''",
        "ALTER TABLE leads ADD COLUMN pac_snap TEXT DEFAULT ''",
        "ALTER TABLE leads ADD COLUMN consome INTEGER DEFAULT 0",
        "ALTER TABLE leads ADD COLUMN motivo TEXT DEFAULT ''",
        "ALTER TABLE pacotes ADD COLUMN status TEXT DEFAULT ''",
        "ALTER TABLE pacotes ADD COLUMN validade INTEGER DEFAULT 0",
        "ALTER TABLE pacotes ADD COLUMN vence TEXT DEFAULT ''",
        "ALTER TABLE pacotes ADD COLUMN prorrogado INTEGER DEFAULT 0",
        "ALTER TABLE pacotes ADD COLUMN lead_id INTEGER",
        "ALTER TABLE pacotes ADD COLUMN avulso REAL DEFAULT 0",
        "ALTER TABLE pacotes ADD COLUMN plano TEXT DEFAULT ''",
        "ALTER TABLE pacotes ADD COLUMN pago_em INTEGER DEFAULT 0",
        "ALTER TABLE pacotes ADD COLUMN devolucao REAL DEFAULT 0",
        "ALTER TABLE pacotes ADD COLUMN aviso_venc INTEGER DEFAULT 0",
        "ALTER TABLE pacotes ADD COLUMN aviso_renov INTEGER DEFAULT 0",
        "ALTER TABLE pacotes ADD COLUMN ref TEXT DEFAULT ''",
        "ALTER TABLE comprovantes ADD COLUMN lote TEXT DEFAULT ''",
        "ALTER TABLE lancamentos ADD COLUMN motivo TEXT DEFAULT ''",
        "ALTER TABLE comprovantes ADD COLUMN chave TEXT DEFAULT ''",
        "ALTER TABLE leads ADD COLUMN pessoas INTEGER DEFAULT 1",
        "ALTER TABLE leads ADD COLUMN pessoa2 TEXT DEFAULT ''",
        "ALTER TABLE reviews ADD COLUMN lead_id INTEGER",
        "ALTER TABLE reviews ADD COLUMN paciente_id INTEGER"
      ]) {
        try {
          await db.prepare(q).run();
        } catch (e) {
          if (!/duplicate column/i.test(String((e && e.message) || e))) throw e;
        }
      }
      await db
        .prepare(
          "CREATE UNIQUE INDEX IF NOT EXISTS ux_leads_horario ON leads(hdia,hhora) WHERE hdia<>'' AND status IN ('Novo','Em contato','Agendado')"
        )
        .run();
      await db
        .prepare(
          "INSERT OR IGNORE INTO lancamentos(paciente_id,criado,descricao,tipo,valor,status,pacote_id,servico,sessoes,referencia,origem,atualizado) SELECT paciente_id,criado,'Sessão avulsa — '||servico,'avulso',COALESCE(valor,0),CASE WHEN pago=1 THEN 'pago' ELSE 'pendente' END,NULL,servico,1,'sessao:'||id,'migracao',criado FROM sessoes WHERE pacote_id IS NULL AND lead_id IS NULL"
        )
        .run();
      await db
        .prepare(
          "INSERT OR IGNORE INTO lancamentos(paciente_id,criado,descricao,tipo,valor,status,pacote_id,servico,sessoes,referencia,origem,atualizado) SELECT paciente_id,criado,'Pacote: '||nome||' — '||total||' sessões'||CASE WHEN COALESCE(servico,'')<>'' THEN ' · '||servico ELSE '' END,'pacote',COALESCE(valor,0),'sem_status',id,COALESCE(servico,''),total,'pacote:'||id,'migracao',criado FROM pacotes"
        )
        .run();
      await db.batch(
        [
          "CREATE INDEX IF NOT EXISTS idx_leads_ref ON leads(ref)",
          "CREATE INDEX IF NOT EXISTS idx_leads_whatsapp ON leads(whatsapp)",
          "CREATE INDEX IF NOT EXISTS idx_leads_paciente ON leads(paciente_id)",
          "CREATE UNIQUE INDEX IF NOT EXISTS idx_sessoes_lead_unique ON sessoes(lead_id) WHERE lead_id IS NOT NULL",
          "CREATE INDEX IF NOT EXISTS idx_portal_sessoes_pac ON portal_sessoes(paciente_id)",
          "CREATE INDEX IF NOT EXISTS idx_portal_convites_pac ON portal_convites(paciente_id)",
          "CREATE INDEX IF NOT EXISTS idx_portal_rate_lookup ON portal_rate(ip,acao,ts)",
          "CREATE INDEX IF NOT EXISTS idx_portal_eventos_pac ON portal_eventos(paciente_id)",
          "CREATE UNIQUE INDEX IF NOT EXISTS ux_pacotes_ref ON pacotes(ref) WHERE ref<>''",
          "CREATE INDEX IF NOT EXISTS idx_leads_pacote ON leads(pacote_id)",
          "CREATE INDEX IF NOT EXISTS idx_sessoes_pacote ON sessoes(pacote_id)",
          "CREATE INDEX IF NOT EXISTS idx_pacote_hist ON pacote_historico(pacote_id)",
          "CREATE INDEX IF NOT EXISTS idx_comprovantes_lote ON comprovantes(lote)",
          "CREATE INDEX IF NOT EXISTS idx_comprovantes_chave ON comprovantes(chave)",
          "CREATE UNIQUE INDEX IF NOT EXISTS ux_reviews_lead ON reviews(lead_id) WHERE lead_id IS NOT NULL",
          "CREATE INDEX IF NOT EXISTS idx_espera_status ON lista_espera(status)"
        ].map((s) => db.prepare(s))
      );
      /* V30: pedidos avulsos já feitos guardam o preço da época (R$ 50 no Relaxamento), antes da troca para R$ 60. Roda uma vez. */ if (
        !(await db.prepare("SELECT 1 FROM config WHERE k='v30_precos'").first())
      ) {
        await db.batch([
          db.prepare(
            "UPDATE leads SET valor=50 WHERE COALESCE(valor,0)=0 AND pacote_id IS NULL AND servico='Massagem relaxante + Ventosaterapia' AND status IN ('Novo','Em contato','Agendado')"
          ),
          db.prepare(
            "UPDATE leads SET valor=80 WHERE COALESCE(valor,0)=0 AND pacote_id IS NULL AND servico='Liberação miofascial + Ventosaterapia' AND status IN ('Novo','Em contato','Agendado')"
          ),
          db.prepare(
            "UPDATE leads SET valor=100 WHERE COALESCE(valor,0)=0 AND pacote_id IS NULL AND servico='Ventosa + Liberação + Dry needling' AND status IN ('Novo','Em contato','Agendado')"
          ),
          db.prepare("INSERT OR IGNORE INTO config(k,v) VALUES('v30_precos','1')")
        ]);
      }
    }
  },
  {
    id: 2,
    nome: "V51: registro de erros do servidor (tabela erros)",
    rodar: async (db) => {
      await db
        .prepare(
          "CREATE TABLE IF NOT EXISTS erros(id INTEGER PRIMARY KEY AUTOINCREMENT, chave TEXT UNIQUE, rota TEXT, metodo TEXT, msg TEXT, vezes INTEGER DEFAULT 1, primeiro INTEGER, ultimo INTEGER, visto INTEGER DEFAULT 0)"
        )
        .run();
      await db.prepare("CREATE INDEX IF NOT EXISTS idx_erros_visto ON erros(visto,ultimo)").run();
    }
  },
  {
    id: 3,
    nome: "V61: notificações no celular da Yasmim (aparelhos e avisos do painel)",
    rodar: async (db) => {
      await db
        .prepare(
          "CREATE TABLE IF NOT EXISTS admin_push(id INTEGER PRIMARY KEY AUTOINCREMENT, endpoint TEXT NOT NULL UNIQUE, criado INTEGER, ultimo INTEGER)"
        )
        .run();
      await db
        .prepare(
          "CREATE TABLE IF NOT EXISTS admin_avisos(id INTEGER PRIMARY KEY AUTOINCREMENT, texto TEXT, criado INTEGER, entregue INTEGER DEFAULT 0)"
        )
        .run();
    }
  },
  {
    id: 4,
    nome: "V63: deslocamento no registro de atendimento",
    rodar: async (db) => {
      try {
        await db.prepare("ALTER TABLE sessoes ADD COLUMN deslocamento REAL DEFAULT 0").run();
      } catch (e) {
        if (!/duplicate column/i.test(String((e && e.message) || e))) throw e;
      }
    }
  },
  {
    id: 5,
    nome: "V65: passkeys (entrar com digital, rosto ou PIN do aparelho)",
    rodar: async (db) => {
      await db
        .prepare(
          "CREATE TABLE IF NOT EXISTS passkeys(id INTEGER PRIMARY KEY AUTOINCREMENT, area TEXT NOT NULL, dono TEXT NOT NULL, cred TEXT NOT NULL UNIQUE, chave TEXT NOT NULL, alg INTEGER NOT NULL, contador INTEGER DEFAULT 0, nome TEXT, criado INTEGER, ultimo INTEGER)"
        )
        .run();
      await db.prepare("CREATE INDEX IF NOT EXISTS idx_passkeys_dono ON passkeys(area,dono)").run();
      await db
        .prepare(
          "CREATE TABLE IF NOT EXISTS passkey_desafios(hash TEXT PRIMARY KEY, area TEXT, tipo TEXT, dono TEXT, expira INTEGER)"
        )
        .run();
    }
  },
  {
    id: 6,
    nome: "V70: passkey presa à senha e índices das páginas públicas",
    rodar: async (db) => {
      try {
        await db.prepare("ALTER TABLE passkeys ADD COLUMN marca TEXT").run();
      } catch (e) {
        if (!/duplicate column/i.test(String((e && e.message) || e))) throw e;
      }
      /* índices para as páginas públicas lerem pouco do banco (cota gratuita) */
      await db.prepare("CREATE INDEX IF NOT EXISTS idx_leads_hdia ON leads(hdia)").run();
      await db.prepare("CREATE INDEX IF NOT EXISTS idx_leads_status ON leads(status)").run();
      await db.prepare("CREATE INDEX IF NOT EXISTS idx_reviews_aprovada ON reviews(aprovada)").run();
    }
  },
  {
    id: 7,
    nome: "V71: código de envio (salvar duas vezes não duplica atendimento nem lançamento)",
    rodar: async (db) => {
      for (const t of ["sessoes", "lancamentos"]) {
        try {
          await db.prepare("ALTER TABLE " + t + " ADD COLUMN envio TEXT").run();
        } catch (e) {
          if (!/duplicate column/i.test(String((e && e.message) || e))) throw e;
        }
        await db.prepare("CREATE INDEX IF NOT EXISTS idx_" + t + "_envio ON " + t + "(envio)").run();
      }
    }
  }
];

const preparar = async (db) => {
  if (!initPromise) {
    initPromise = (async () => {
      await db
        .prepare("CREATE TABLE IF NOT EXISTS migracoes(id INTEGER PRIMARY KEY, nome TEXT, aplicada INTEGER)")
        .run();
      const feitas = new Set(
        ((await db.prepare("SELECT id FROM migracoes").all()).results || []).map((r) => Number(r.id))
      );
      for (const mg of MIGRACOES) {
        if (feitas.has(mg.id)) continue;
        await mg.rodar(db);
        await db
          .prepare("INSERT OR IGNORE INTO migracoes(id,nome,aplicada) VALUES(?,?,?)")
          .bind(mg.id, mg.nome, Date.now())
          .run();
      }
    })().catch((e) => {
      initPromise = null;
      throw e;
    });
  }
  await initPromise;
};

export { SQL, MIGRACOES, preparar };
