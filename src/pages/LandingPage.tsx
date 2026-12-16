
const APP_URL = '/login';

const steps = [
  ['01', 'Crie sua conta', 'Só precisa de e-mail e senha.'],
  ['02', 'Monte um plano', 'Escolha exercícios, séries, repetições e descanso.'],
  ['03', 'Inicie o treino', 'Use um plano ou faça um treino avulso.'],
  ['04', 'Acompanhe', 'Finalize e acompanhe sua evolução.'],
];

const features = [
  {
    number: '01',
    name: 'Planos de treino',
    description: 'Organize sua rotina antes mesmo de chegar à academia.',
    icon: '▤',
  },
  {
    number: '02',
    name: 'Exercícios',
    description: 'Utilize o catálogo ou crie seus próprios exercícios.',
    icon: '⌁',
  },
  {
    number: '03',
    name: 'Volume de treino',
    description: 'Acompanhe automaticamente a carga e as repetições.',
    icon: '↗',
  },
  {
    number: '04',
    name: 'Histórico',
    description: 'Visualize sessões, calendário e sua consistência.',
    icon: '◷',
  },
  {
    number: '05',
    name: 'Descanso inteligente',
    description: 'Controle seus intervalos sem perder o ritmo.',
    icon: '◴',
  },
  {
    number: '06',
    name: 'Sua conta',
    description: 'Tenha controle sobre seus dados e configurações.',
    icon: '◎',
  },
];

const faq = [
  [
    'Preciso instalar alguma coisa?',
    'Não. O KOVR funciona diretamente no navegador.',
  ],
  [
    'Posso treinar sem montar um plano?',
    'Sim. Você pode iniciar um treino avulso.',
  ],
  [
    'Posso corrigir uma série?',
    'Sim. Edite os registros durante o treino ou posteriormente pelo Histórico.',
  ],
];

const wrap = 'mx-auto w-full max-w-[1280px] px-5 sm:px-8 lg:px-12';

const sectionTitle =
  'font-display text-4xl font-bold tracking-tight text-white sm:text-5xl lg:text-6xl';

const buttonPrimary =
  'inline-flex items-center justify-center gap-3 rounded-lg bg-plum px-7 py-4 font-semibold text-white transition-all duration-300 hover:bg-[#85496a] hover:shadow-lg hover:shadow-plum/20';

export function LandingPage() {
  return (
    <div className="min-h-screen overflow-hidden bg-graphite text-[#C9CDD3]">

            {/* HEADER TRANSPARENTE SOBREPOSTO */}
      <header className="absolute inset-x-0 top-0 z-50">
        <nav className={`${wrap} flex h-24 items-center justify-between`}>
          <a href="#" className="flex items-center gap-3">
            <img
              src="/kovr-logo.png"
              alt="KOVR"
              className="h-8 w-8 object-contain"
            />
            <span className="font-display text-xl font-bold tracking-tight text-white">
              KOVR
            </span>
          </a>

          {/* Links agrupados à direita junto com o botão Entrar */}
          <div className="flex items-center gap-8">
            <div className="hidden items-center gap-8 text-sm font-medium text-[#D0D0D6] md:flex">
              <a href="#app" className="transition-colors hover:text-white">
                O app
              </a>
              <a href="#comecar" className="transition-colors hover:text-white">
                Como começar
              </a>
              <a href="#duvidas" className="transition-colors hover:text-white">
                Dúvidas
              </a>
            </div>

            <a
              href={APP_URL}
              className="rounded-lg border border-white/25 bg-black/20 px-4 py-2 text-sm font-semibold text-white backdrop-blur-sm transition-all hover:border-white/50 hover:bg-white/10"
            >
              Entrar <span className="ml-1">↗</span>
            </a>
          </div>
        </nav>
      </header>

      <main>
        {/* HERO FULL-BLEED */}
        <section className="relative isolate flex min-h-[88vh] flex-col justify-between overflow-hidden bg-[#0B0A0D]">
          
          {/* IMAGEM DE FUNDO */}
          <div className="pointer-events-none absolute inset-0 -z-10">
            <img
              src="/kovr-hero.png"
              alt="Equipamentos de academia com iluminação bordô"
              fetchPriority="high"
              className="h-full w-full object-cover object-[70%_center]"
            />

            {/* Gradiente da esquerda para a direita (garante leitura do texto) */}
            <div className="absolute inset-0 bg-gradient-to-r from-[#0B0A0D] via-[#0B0A0D]/80 to-transparent" />

            {/* Gradiente superior e inferior para integrar com o resto do site */}
            <div className="absolute inset-0 bg-gradient-to-b from-[#0B0A0D]/60 via-transparent to-graphite" />
          </div>

          {/* CONTEÚDO PRINCIPAL */}
          <div className={`${wrap} flex flex-1 items-center pb-16 pt-32 lg:py-36`}>
            <div className="max-w-xl">
              {/* Badge */}
              <div className="mb-8 inline-flex items-center gap-2.5 rounded-full border border-white/15 bg-black/40 px-4 py-1.5 backdrop-blur-md">
                <span className="h-2 w-2 rounded-full bg-ice shadow-[0_0_8px_#8FD3D6]" />
                <span className="text-xs font-medium tracking-wide text-[#E2E2E8]">
                  Seu treino. Seu ritmo.
                </span>
              </div>

              {/* Título */}
              <h1 className="font-display text-6xl font-bold leading-[0.95] tracking-[-0.04em] text-white sm:text-7xl lg:text-[84px]">
                Sem ruído.
                <br />
                <span className="text-[#9E587C]">
                  Só treino.
                </span>
              </h1>

              {/* Subtítulo */}
              <p className="mt-7 max-w-md text-base leading-relaxed text-[#C2C3CA] sm:text-lg">
                Anote cargas, acompanhe repetições e controle seus intervalos.
                Menos distrações, mais foco no que realmente importa.
              </p>

              {/* Botões */}
              <div className="mt-9 flex flex-wrap items-center gap-7">
                <a
                  href={APP_URL}
                  className="inline-flex items-center justify-center gap-2.5 rounded-lg bg-[#85496A] px-7 py-3.5 text-sm font-semibold text-white transition-all duration-300 hover:bg-[#99577B] hover:shadow-lg hover:shadow-[#85496A]/25"
                >
                  Começar agora
                  <span>↗</span>
                </a>

                <a
                  href="#app"
                  className="text-sm font-medium text-[#D0D0D6] transition-colors hover:text-white"
                >
                  Conhecer o KOVR
                  <span className="ml-2">↓</span>
                </a>
              </div>

              {/* Assinatura inferior */}
              <div className="mt-16 flex items-center gap-3">
                <span className="font-display text-sm font-bold tracking-wider text-[#9E587C]">
                  KOVR
                </span>
                <span className="h-1 w-1 rounded-full bg-[#777780]" />
                <span className="text-xs text-[#8E8E98]">
                  Sem ruído. Só treino.
                </span>
              </div>
            </div>
          </div>

          {/* LINHA DE IDENTIDADE */}
          <div className="relative z-10 border-y border-white/[0.06] bg-graphite/60 backdrop-blur-sm">
            <div className={`${wrap} flex flex-wrap items-center justify-between gap-5 py-5 text-xs uppercase tracking-[0.15em] text-[#85858F]`}>
              <span>01 — Planejamento</span>
              <span className="hidden text-plum sm:block">✳</span>
              <span>02 — Execução</span>
              <span className="hidden text-plum sm:block">✳</span>
              <span>03 — Evolução</span>
              <span className="hidden text-plum sm:block">✳</span>
              <span>KOVR TRAINING</span>
            </div>
          </div>
        </section>


        {/* FUNCIONALIDADES */}
        <section id="app" className="scroll-mt-20 py-24 sm:py-32">
          <div className={wrap}>

            <div className="mb-12 flex flex-col justify-between gap-6 md:flex-row md:items-end">

              <div>
                <p className="mb-4 text-xs font-bold uppercase tracking-[0.2em] text-[#A65D82]">
                  01 / Funcionalidades
                </p>

                <h2 className={sectionTitle}>
                  Tudo no lugar.
                  <br />
                  <span className="text-[#85858F]">
                    Foco no treino.
                  </span>
                </h2>
              </div>

              <p className="max-w-sm text-sm leading-7 text-[#92939C]">
                Uma experiência pensada para deixar a organização mais simples
                e seu tempo na academia mais produtivo.
              </p>

            </div>

            <div className="overflow-hidden rounded-2xl border border-white/10 bg-[#1C1C23]">
              <img
                src="/readme/telas.png"
                alt="Telas do KOVR: planos, treino ativo e histórico"
                loading="lazy"
                className="w-full object-contain"
              />
            </div>

            <div className="mt-8 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">

              {features.map((feature) => (
                <article
                  key={feature.number}
                  className="group rounded-xl border border-white/[0.07] bg-white/[0.02] p-6 transition-all duration-300 hover:border-plum/50 hover:bg-plum/[0.06]"
                >

                  <div className="flex items-center justify-between">
                    <span className="font-display text-3xl font-bold text-plum transition-colors group-hover:text-[#C0789D]">
                      {feature.number}
                    </span>

                    <span className="text-2xl text-[#92939C] transition-colors group-hover:text-ice">
                      {feature.icon}
                    </span>
                  </div>

                  <h3 className="mt-8 font-display text-2xl font-bold text-white">
                    {feature.name}
                  </h3>

                  <p className="mt-2 text-sm leading-6 text-[#92939C]">
                    {feature.description}
                  </p>

                </article>
              ))}

            </div>
          </div>
        </section>

        {/* COMO COMEÇAR */}
        <section
          id="comecar"
          className="scroll-mt-20 border-y border-white/[0.06] bg-[#1C1A20] py-24 sm:py-32"
        >
          <div className={wrap}>

            <p className="mb-4 text-xs font-bold uppercase tracking-[0.2em] text-[#A65D82]">
              02 / Comece agora
            </p>

            <h2 className={sectionTitle}>
              Sem complicação.
              <br />
              <span className="text-[#85858F]">
                Do primeiro acesso ao treino.
              </span>
            </h2>

            <div className="mt-16 grid gap-10 sm:grid-cols-2 lg:grid-cols-4">

              {steps.map(([number, name, description]) => (
                <article
                  key={number}
                  className="relative border-t border-white/15 pt-6"
                >

                  <span className="font-display text-6xl font-bold text-ice">
                    {number}
                  </span>

                  <h3 className="mt-6 font-display text-2xl font-bold text-white">
                    {name}
                  </h3>

                  <p className="mt-3 text-sm leading-6 text-[#92939C]">
                    {description}
                  </p>

                </article>
              ))}

            </div>
          </div>
        </section>

        {/* TEMAS */}
        <section className="py-24 sm:py-32">
          <div className={wrap}>

            <div className="mb-12">
              <p className="mb-4 text-xs font-bold uppercase tracking-[0.2em] text-[#A65D82]">
                03 / Sua experiência
              </p>

              <h2 className={sectionTitle}>
                Seu estilo.
                <br />
                <span className="text-[#85858F]">
                  Sua interface.
                </span>
              </h2>

              <p className="mt-5 max-w-lg text-sm leading-7 text-[#92939C]">
                Uma interface confortável para acompanhar seus treinos em
                diferentes ambientes e condições de iluminação.
              </p>
            </div>

            <div className="overflow-hidden rounded-2xl border border-white/10 bg-[#1C1C23]">
              <img
                src="/readme/temas.png"
                alt="Interface do KOVR nos temas claro e escuro"
                loading="lazy"
                className="w-full object-contain"
              />
            </div>

            <div className="mt-5 flex flex-wrap gap-3">
              <span className="rounded-full border border-white/10 px-4 py-2 text-xs text-[#B5B5BD]">
                ◐ Tema escuro
              </span>

              <span className="rounded-full border border-white/10 px-4 py-2 text-xs text-[#B5B5BD]">
                ◑ Tema claro
              </span>
            </div>

          </div>
        </section>

        {/* DÚVIDAS */}
        <section
          id="duvidas"
          className="scroll-mt-20 border-t border-white/[0.06] py-24 sm:py-32"
        >
          <div className={`${wrap} grid gap-12 lg:grid-cols-[0.8fr_1.2fr]`}>

            <div>
              <p className="mb-4 text-xs font-bold uppercase tracking-[0.2em] text-[#A65D82]">
                04 / FAQ
              </p>

              <h2 className={sectionTitle}>
                Dúvidas?
                <br />
                <span className="text-[#85858F]">
                  Sem ruído.
                </span>
              </h2>

              <p className="mt-5 max-w-sm text-sm leading-7 text-[#92939C]">
                Algumas respostas para você começar a usar o KOVR.
              </p>
            </div>

            <div>
              {faq.map(([question, answer], index) => (
                <details
                  key={question}
                  className="group border-b border-white/10 py-6"
                >

                  <summary className="flex cursor-pointer list-none items-center justify-between gap-5 font-semibold text-white marker:hidden">

                    <span className="flex items-center gap-4">
                      <span className="font-display text-sm text-plum">
                        0{index + 1}
                      </span>

                      {question}
                    </span>

                    <span className="text-xl text-[#92939C] transition-transform group-open:rotate-45">
                      +
                    </span>

                  </summary>

                  <p className="mt-5 pl-10 text-sm leading-7 text-[#92939C]">
                    {answer}
                  </p>

                </details>
              ))}
            </div>

          </div>
        </section>

        {/* CTA FINAL */}
        <section className="px-5 pb-20 sm:px-8 sm:pb-28">

          <div className="relative mx-auto max-w-[1280px] overflow-hidden rounded-2xl border border-white/10 bg-[#251B24] px-6 py-20 text-center sm:px-12 sm:py-28">

            <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_center,rgba(113,61,89,0.3),transparent_70%)]" />

            <div className="relative z-10">

              <p className="mb-5 text-xs font-bold uppercase tracking-[0.25em] text-ice">
                KOVR / TRAINING
              </p>

              <h2 className="font-display text-5xl font-bold tracking-tight text-white sm:text-6xl lg:text-7xl">
                Seu próximo treino
                <br />
                começa aqui.
              </h2>

              <p className="mx-auto mt-6 max-w-md text-sm leading-7 text-[#B5AAB2]">
                Organize sua rotina, registre seu progresso e mantenha o foco
                no que realmente importa.
              </p>

              <a
                href={APP_URL}
                className="mt-9 inline-flex items-center gap-3 rounded-lg bg-white px-8 py-4 font-semibold text-[#211820] transition-all hover:bg-[#E5DCE2]"
              >
                Acessar o KOVR
                <span>↗</span>
              </a>

            </div>
          </div>
        </section>

      </main>

      {/* FOOTER */}
      <footer className="border-t border-white/[0.06]">
        <div className={`${wrap} flex flex-col items-center justify-between gap-5 py-8 sm:flex-row`}>

          <a href="#" className="flex items-center gap-2 font-display text-xl font-bold text-white">
            <img
              src="/kovr-logo.png"
              alt=""
              className="h-7 w-7 rounded-md"
            />
            KOVR
          </a>

          <p className="text-center text-xs text-[#777780]">
            Sem ruído. Só treino.
          </p>

          <p className="text-xs text-[#777780]">
            © {new Date().getFullYear()} KOVR.
          </p>

        </div>
      </footer>

    </div>
  );
}
