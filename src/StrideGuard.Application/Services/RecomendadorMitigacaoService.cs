using StrideGuard.Application.DTOs;

namespace StrideGuard.Application.Services;

public class RecomendadorMitigacaoService
{
    public List<RecomendacaoMitigacaoDto> SugerirRecomendacoes(
        string categoriaStride,
        string tipoComponente,
        string fronteiraConfianca,
        int scoreRiscoAtual)
    {
        var categoria = NormalizarCategoria(categoriaStride);
        var componente = string.IsNullOrWhiteSpace(tipoComponente) ? "ApiRest" : tipoComponente.Trim();
        var fronteira = string.IsNullOrWhiteSpace(fronteiraConfianca) ? "InternetPublica" : fronteiraConfianca.Trim();
        var expostoInternet = fronteira.Contains("Internet", StringComparison.OrdinalIgnoreCase);

        var recomendacoes = new List<RecomendacaoMitigacaoDto>();

        switch (categoria)
        {
            case "Spoofing":
                recomendacoes.Add(new RecomendacaoMitigacaoDto
                {
                    CodigoPlaybook = "OWASP-ASVS-V2.1",
                    Titulo = "Autenticação JWT Assimétrica (RS256) com Expiração Curta",
                    CategoriaStride = categoria,
                    ComponenteAlvo = componente,
                    FronteiraAlvo = fronteira,
                    DescricaoTecnica = "Implementar validação estrita de assinatura digital assimétrica, emissor (iss), audiência (aud) e rotação de refresh tokens.",
                    ImplementacaoSugerida = "Configurar JwtBearerOptions com ValidateIssuerSigningKey = true, ClockSkew = TimeSpan.Zero e expiração de 15 minutos.",
                    CriterioVistoria = "Enviar requisição com token adulterado ou expirado e confirmar rejeição imediata com HTTP 401 Unauthorized.",
                    ReducaoRiscoPercentual = 80,
                    NivelResidualEstimado = CalcularNivelResidual(scoreRiscoAtual, 0.20)
                });
                recomendacoes.Add(new RecomendacaoMitigacaoDto
                {
                    CodigoPlaybook = "NIST-IA-2",
                    Titulo = expostoInternet
                        ? "Autenticação Multifator (MFA) + Bloqueio Progressivo de Brute-Force"
                        : "Autenticação Mútua TLS (mTLS) entre Serviços Internos",
                    CategoriaStride = categoria,
                    ComponenteAlvo = componente,
                    FronteiraAlvo = fronteira,
                    DescricaoTecnica = expostoInternet
                        ? "Exigir segundo fator em fluxos críticos e aplicar rate-limit por IP/conta após 5 tentativas inválidas."
                        : "Validar certificados X.509 de cliente e servidor para impedir falsificação de identidade na rede interna.",
                    ImplementacaoSugerida = expostoInternet
                        ? "Habilitar TOTP/WebAuthn no IdP e política LockoutOnFailure no middleware de autenticação."
                        : "Configurar ClientCertificateMode.RequireCertificate no Kestrel/Reverse Proxy.",
                    CriterioVistoria = expostoInternet
                        ? "Simular 6 tentativas consecutivas de login inválido e verificar bloqueio temporário (HTTP 429/423)."
                        : "Tentar conexão sem certificado cliente válido e confirmar recusa no handshake TLS.",
                    ReducaoRiscoPercentual = 75,
                    NivelResidualEstimado = CalcularNivelResidual(scoreRiscoAtual, 0.25)
                });
                break;

            case "Tampering":
                recomendacoes.Add(new RecomendacaoMitigacaoDto
                {
                    CodigoPlaybook = "OWASP-ASVS-V5.1",
                    Titulo = "Validação Estrita de Esquema + Consultas Parametrizadas (ORM)",
                    CategoriaStride = categoria,
                    ComponenteAlvo = componente,
                    FronteiraAlvo = fronteira,
                    DescricaoTecnica = "Sanitizar payloads de entrada com FluentValidation/DataAnnotations e eliminar concatenação dinâmica em consultas SQL.",
                    ImplementacaoSugerida = "Aplicar DTOs imutáveis na borda da API e utilizar exclusivamente LINQ/parâmetros tipados no Entity Framework Core.",
                    CriterioVistoria = "Submeter payloads malformados e vetores de SQL/NoSQL Injection e confirmar bloqueio HTTP 400 sem alteração no banco.",
                    ReducaoRiscoPercentual = 85,
                    NivelResidualEstimado = CalcularNivelResidual(scoreRiscoAtual, 0.15)
                });
                recomendacoes.Add(new RecomendacaoMitigacaoDto
                {
                    CodigoPlaybook = "NIST-SC-8",
                    Titulo = "Integridade em Trânsito (HSTS + TLS 1.3) e Assinatura HMAC de Payloads",
                    CategoriaStride = categoria,
                    ComponenteAlvo = componente,
                    FronteiraAlvo = fronteira,
                    DescricaoTecnica = "Garantir confidencialidade e integridade contra ataques Man-in-the-Middle e adulteração de mensagens.",
                    ImplementacaoSugerida = "Ativar app.UseHsts(), redirecionamento HTTPS obrigatório e cabeçalho X-Signature HMAC-SHA256 em integrações.",
                    CriterioVistoria = "Interceptar requisição em trânsito, alterar 1 byte do corpo JSON e confirmar rejeição por falha de integridade.",
                    ReducaoRiscoPercentual = 75,
                    NivelResidualEstimado = CalcularNivelResidual(scoreRiscoAtual, 0.25)
                });
                break;

            case "Repudiation":
                recomendacoes.Add(new RecomendacaoMitigacaoDto
                {
                    CodigoPlaybook = "OWASP-ASVS-V7.1",
                    Titulo = "Trilha de Auditoria Imutável com Correlation-ID e Timestamp UTC",
                    CategoriaStride = categoria,
                    ComponenteAlvo = componente,
                    FronteiraAlvo = fronteira,
                    DescricaoTecnica = "Registrar logs estruturados contendo ID do usuário autenticado, IP de origem, ação executada, entidade afetada e carimbo UTC.",
                    ImplementacaoSugerida = "Implementar Interceptor no EF Core (SaveChangesAsync) gravando trilha append-only em tabela de auditoria ou SIEM.",
                    CriterioVistoria = "Executar operação crítica de alteração/exclusão e comprovar registro íntegro com autor, horário UTC e antes/depois.",
                    ReducaoRiscoPercentual = 80,
                    NivelResidualEstimado = CalcularNivelResidual(scoreRiscoAtual, 0.20)
                });
                break;

            case "InformationDisclosure":
                recomendacoes.Add(new RecomendacaoMitigacaoDto
                {
                    CodigoPlaybook = "OWASP-ASVS-V7.4",
                    Titulo = "Supressão de Stack Traces (RFC 7807) + Mascaramento de Dados Sensíveis",
                    CategoriaStride = categoria,
                    ComponenteAlvo = componente,
                    FronteiraAlvo = fronteira,
                    DescricaoTecnica = "Impedir vazamento de detalhes internos de exceção, strings de conexão e campos PII/credenciais nas respostas HTTP e logs.",
                    ImplementacaoSugerida = "Padronizar GlobalExceptionHandler retornando ProblemDetails genérico em produção e aplicar [JsonIgnore] em hashes/segredos.",
                    CriterioVistoria = "Forçar exceção interna (HTTP 500) e validar que nenhum stack trace, nome de tabela ou path interno é retornado.",
                    ReducaoRiscoPercentual = 85,
                    NivelResidualEstimado = CalcularNivelResidual(scoreRiscoAtual, 0.15)
                });
                recomendacoes.Add(new RecomendacaoMitigacaoDto
                {
                    CodigoPlaybook = "NIST-SC-28",
                    Titulo = "Criptografia em Repouso (TDE / AES-256) e Cofre de Segredos",
                    CategoriaStride = categoria,
                    ComponenteAlvo = componente,
                    FronteiraAlvo = fronteira,
                    DescricaoTecnica = "Proteger dados armazenados em disco e remover chaves/senhas hardcoded de arquivos de configuração.",
                    ImplementacaoSugerida = "Habilitar Transparent Data Encryption no SQL Server e injetar segredos exclusivamente via variáveis de ambiente/Vault.",
                    CriterioVistoria = "Auditar repositório e appsettings garantindo zero credenciais em texto claro e criptografia ativa no volume de dados.",
                    ReducaoRiscoPercentual = 75,
                    NivelResidualEstimado = CalcularNivelResidual(scoreRiscoAtual, 0.25)
                });
                break;

            case "DenialOfService":
                recomendacoes.Add(new RecomendacaoMitigacaoDto
                {
                    CodigoPlaybook = "OWASP-API4-2023",
                    Titulo = "Rate Limiting por IP/Token + Limite de Tamanho de Payload",
                    CategoriaStride = categoria,
                    ComponenteAlvo = componente,
                    FronteiraAlvo = fronteira,
                    DescricaoTecnica = "Limitar requisições concorrentes por cliente e restringir payloads excessivos para evitar exaustão de CPU, memória e pool de conexões.",
                    ImplementacaoSugerida = "Configurar builder.Services.AddRateLimiter() (Fixed/Sliding Window) e MaxRequestBodySize no Kestrel.",
                    CriterioVistoria = "Disparar rajada acima do limite configurado e confirmar resposta HTTP 429 Too Many Requests sem degradação da API.",
                    ReducaoRiscoPercentual = 80,
                    NivelResidualEstimado = CalcularNivelResidual(scoreRiscoAtual, 0.20)
                });
                break;

            default: // ElevationOfPrivilege
                recomendacoes.Add(new RecomendacaoMitigacaoDto
                {
                    CodigoPlaybook = "OWASP-ASVS-V4.1",
                    Titulo = "Controle de Acesso Baseado em Ownership (ABAC/RBAC) no Domínio",
                    CategoriaStride = categoria,
                    ComponenteAlvo = componente,
                    FronteiraAlvo = fronteira,
                    DescricaoTecnica = "Validar explicitamente em toda operação se o usuário autenticado é proprietário do recurso (prevenção contra IDOR/BOLA).",
                    ImplementacaoSugerida = "Filtrar consultas pelo UsuarioId extraído exclusivamente do claim 'sub' do token JWT validado, nunca do corpo da requisição.",
                    CriterioVistoria = "Tentar acessar ou alterar recurso de outro usuário usando token válido de perfil comum e confirmar bloqueio HTTP 403/404.",
                    ReducaoRiscoPercentual = 85,
                    NivelResidualEstimado = CalcularNivelResidual(scoreRiscoAtual, 0.15)
                });
                break;
        }

        return recomendacoes
            .OrderByDescending(r => r.ReducaoRiscoPercentual)
            .ToList();
    }

    private static string NormalizarCategoria(string categoria)
    {
        if (string.IsNullOrWhiteSpace(categoria)) return "ElevationOfPrivilege";
        var c = categoria.Replace(" ", "").Trim();

        if (c.StartsWith("S", StringComparison.OrdinalIgnoreCase)) return "Spoofing";
        if (c.StartsWith("T", StringComparison.OrdinalIgnoreCase)) return "Tampering";
        if (c.StartsWith("R", StringComparison.OrdinalIgnoreCase)) return "Repudiation";
        if (c.StartsWith("I", StringComparison.OrdinalIgnoreCase)) return "InformationDisclosure";
        if (c.StartsWith("D", StringComparison.OrdinalIgnoreCase)) return "DenialOfService";
        return "ElevationOfPrivilege";
    }

    private static string CalcularNivelResidual(int scoreAtual, double fatorResidual)
    {
        var scoreBase = scoreAtual <= 0 ? 15 : scoreAtual;
        var residual = Math.Max(1, (int)Math.Round(scoreBase * fatorResidual));

        return residual switch
        {
            <= 6 => $"Baixo ({residual})",
            <= 14 => $"Médio ({residual})",
            <= 19 => $"Alto ({residual})",
            _ => $"Crítico ({residual})"
        };
    }
}