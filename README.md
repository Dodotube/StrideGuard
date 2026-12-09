[readme_md_strideguard.md](https://github.com/user-attachments/files/36075406/readme_md_strideguard.md)
# 🛡️ StrideGuard — Plataforma de Modelagem de Ameaças Arquiteturais (STRIDE)

Plataforma web corporativa desenvolvida em **C# / .NET** seguindo os princípios de **Clean Architecture** e **Security by Design** (*Shift-Left Security*), projetada para modelar componentes de software, deduzir automaticamente vetores de ataque pela metodologia **STRIDE**, recomendar playbooks técnicos (**OWASP ASVS / NIST**) e auditar o ciclo de vida das mitigações.

---

## 🚀 Diferenciais e Funcionalidades Principais

* **Autenticação e Isolamento por Proprietário:** Registro e login com hash criptográfico **BCrypt** e emissão de tokens **JWT Bearer** (HMAC-SHA256). Cada arquiteto visualiza e gerencia apenas os seus próprios projetos (**RN04**).
* **Mapeamento de Ativos e Fronteiras de Confiança (*Trust Boundaries*):** Cadastro de componentes estruturais (`API REST`, `Banco de Dados`, `Provedor de Identidade / IdP`, `Frontend SPA`, `Fila de Mensageria`) classificados por zona de exposição (`Internet Pública`, `DMZ` ou `Rede Interna`).
* **Motor STRIDE Automatizado:** Dedução automática de ameaças nas 6 dimensões (**S**poofing, **T**ampering, **R**epudiation, **I**nformation Disclosure, **D**enial of Service, **E**levation of Privilege) a partir da topologia cadastrada (**RN01**, **RN05**).
* **Matriz Determinística de Risco (RN02):** Cálculo automático de severidade via $\text{Score} = \text{Probabilidade} \times \text{Impacto}$ ($1$ a $25$), classificando cada risco em **Baixo** ($1\text{–}6$), **Médio** ($7\text{–}14$), **Alto** ($15\text{–}19$) ou **Crítico** ($20\text{–}25$).
* **🤖 Motor de Auto-Mitigação Guiada (Playbooks OWASP / NIST):** Leitura contextual de `Categoria STRIDE × Componente × Fronteira` para sugerir playbooks técnicos prontos (ex.: `OWASP-ASVS-V2.1`, `NIST-SC-8`, `OWASP-API4-2023`) com preenchimento em 1 clique, implementação sugerida e critério objetivo de vistoria.
* **🔍 Ciclo de Vistoria em 3 Estágios & Cofre de Auditadas (RN03):**
  1. **`🔴 Aberta`:** Ameaça pendente sem contramedida vinculada.
  2. **`🟡 Sob Vistoria`:** Contramedida aplicada, exibindo o controle técnico e o critério de verificação em andamento.
  3. **`🟢 Blindada & Auditada`:** Após validação (**RN03**), a ameaça sai da fila ativa, migra para o **Cofre de Mitigadas & Auditadas**, reduz o **Risco Inerente → Risco Residual** e atualiza a barra de blindagem e o semáforo executivo **GO / NO-GO**.

---

## 🏗️ Arquitetura e Stack Tecnológica

A solução está organizada em **Clean Architecture** com inversão de dependência e baixo acoplamento:

```text
StrideGuard/
├── src/
│   ├── StrideGuard.Domain/          # Entidades, Enums e Invariantes de Domínio (RN01–RN05)
│   ├── StrideGuard.Application/     # Casos de Uso, DTOs e Motor de Playbooks OWASP/NIST
│   ├── StrideGuard.Infrastructure/  # Entity Framework Core, AppDbContext, Repositories e DbSeeder
│   ├── StrideGuard.API/             # Controllers REST, JWT, GlobalExceptionHandler, Swagger e Frontend SPA
│   └── StrideGuard.Tests/           # Suíte de Testes Unitários Automatizados (xUnit + Moq)
├── Dockerfile
├── docker-compose.yml
└── README.md
```

* **Backend:** C# / ASP.NET Core Web API (.NET)
* **ORM & Banco de Dados:** Entity Framework Core + Microsoft SQL Server 2022
* **Containerização:** Docker & Docker Compose
* **Documentação de API:** OpenAPI 3.0 / Swagger UI (`/swagger`)
* **Frontend:** HTML5, Tailwind CSS e JavaScript Vanilla integrado à API (`wwwroot/`)
* **Qualidade & Testes:** xUnit + Moq

---

## 📏 Regras de Negócio Implementadas

| Regra | Nome | Descrição Operacional |
| :--- | :--- | :--- |
| **RN01** | Taxonomia STRIDE | Toda ameaça deve pertencer a uma das 6 categorias STRIDE e estar vinculada a um componente existente. |
| **RN02** | Matriz de Risco | Severidade calculada automaticamente por $\text{Probabilidade} \times \text{Impacto}$ ($1\text{–}25$). |
| **RN03** | Trava de Encerramento | Uma ameaça só pode ser validada como **Mitigada** se possuir ao menos uma contramedida aprovada vinculada. |
| **RN04** | Isolamento de Projeto | Somente o proprietário autenticado pode editar ou excluir seus projetos e ativos. |
| **RN05** | Pré-condição de Análise | O motor STRIDE exige ao menos 1 componente cadastrado no projeto antes da execução. |

---

## 🐳 Como Executar via Docker (Recomendado)

1. Certifique-se de que o **Docker Desktop** está em execução.
2. Na pasta raiz do projeto (onde está localizado o `docker-compose.yml`), execute:
   ```powershell
   docker compose up -d --build
   ```
3. Acesse a aplicação no navegador:
   * **Plataforma Web:** `http://localhost:5000`
   * **Documentação Swagger:** `http://localhost:5000/swagger`
4. Utilize as credenciais padrão criadas automaticamente pelo `DbSeeder`:
   * **E-mail:** `arquiteto@strideguard.com`
   * **Senha:** `Stride@123`

---

## 🧪 Como Executar os Testes Automatizados

Na pasta raiz da solução, execute a suíte de testes unitários (**xUnit**):

```powershell
dotnet test --logger "console;verbosity=normal"
```

Os testes validam as invariantes de domínio (`RN01`–`RN03`), a dedução automática do motor STRIDE, o serviço de autenticação e o **Motor de Recomendação de Playbooks OWASP/NIST**.

---

## 🔌 Principais Endpoints da API REST

| Método | Rota | Descrição |
| :--- | :--- | :--- |
| `POST` | `/api/auth/registrar` | Cadastro de novo arquiteto com senha protegida via BCrypt |
| `POST` | `/api/auth/login` | Autenticação e emissão de token JWT Bearer |
| `GET / POST` | `/api/projetos` | Listagem e criação de projetos de arquitetura |
| `POST` | `/api/projetos/{id}/componentes` | Cadastro de componente e fronteira de confiança |
| `POST` | `/api/projetos/{id}/analisar-stride` | Execução do motor automático STRIDE + Matriz RN02 |
| `GET` | `/api/ameacas/recomendacoes` | Sugestão automática de playbooks OWASP ASVS / NIST por vetor |
| `POST` | `/api/ameacas/{id}/mitigacoes` | Registro de contramedida técnica (coloca ameaça *Sob Vistoria*) |
| `PUT` | `/api/ameacas/{id}` | Validação e encerramento como *Mitigada* (valida trava **RN03**) |

---

## 👤 Autor

**Paulo Israel de Aguiar** — Engenharia de Software / Desenvolvimento de Sistemas (UniCEUB)
