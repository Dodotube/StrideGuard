namespace StrideGuard.Application.DTOs;

public class RecomendacaoMitigacaoDto
{
    public string CodigoPlaybook { get; set; } = string.Empty;
    public string Titulo { get; set; } = string.Empty;
    public string CategoriaStride { get; set; } = string.Empty;
    public string ComponenteAlvo { get; set; } = string.Empty;
    public string FronteiraAlvo { get; set; } = string.Empty;
    public string DescricaoTecnica { get; set; } = string.Empty;
    public string ImplementacaoSugerida { get; set; } = string.Empty;
    public string CriterioVistoria { get; set; } = string.Empty;
    public int ReducaoRiscoPercentual { get; set; }
    public string NivelResidualEstimado { get; set; } = string.Empty;
}