using StrideGuard.Application.Services;
using Xunit;

namespace StrideGuard.Tests;

public class RecomendadorMitigacaoTests
{
    private readonly RecomendadorMitigacaoService _service = new();

    [Theory]
    [InlineData("Spoofing", "ApiRest", "InternetPublica", 20)]
    [InlineData("Tampering", "BancoDeDados", "RedeInterna", 16)]
    [InlineData("Repudiation", "ApiRest", "DMZ", 12)]
    [InlineData("InformationDisclosure", "BancoDeDados", "RedeInterna", 25)]
    [InlineData("DenialOfService", "ApiRest", "InternetPublica", 15)]
    [InlineData("ElevationOfPrivilege", "AutenticacaoIdp", "DMZ", 20)]
    public void SugerirRecomendacoes_DeveRetornarPlaybooksComCriterioDeVistoria(
        string categoria, string componente, string fronteira, int score)
    {
        var resultado = _service.SugerirRecomendacoes(categoria, componente, fronteira, score);

        Assert.NotEmpty(resultado);
        Assert.All(resultado, item =>
        {
            Assert.False(string.IsNullOrWhiteSpace(item.CodigoPlaybook));
            Assert.False(string.IsNullOrWhiteSpace(item.CriterioVistoria));
            Assert.True(item.ReducaoRiscoPercentual >= 70);
            Assert.Contains("Baixo", item.NivelResidualEstimado);
        });
    }
}