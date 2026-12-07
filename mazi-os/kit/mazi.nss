// Tema MAZI para el menu del clic derecho (Nilesoft Shell). Lo copia kit.ps1 sobre imports\theme.nss.
// Vidrio oscuro con acento naranja, esquinas redondas y letra Segoe UI.
theme
{
	name = "modern"
	view = view.compact
	dark = true

	background
	{
		color = #1c1511
		opacity = 92
		effect = 3
	}

	item
	{
		opacity = 100
		radius = 3

		text
		{
			normal = #f5ece0
			select = #ffffff
			disabled = #7d6f62
		}

		back
		{
			select = #8a3d12
		}
	}

	border
	{
		enabled = true
		size = 1
		color = #4a3a2e
		radius = 8
	}

	font
	{
		name = "Segoe UI"
		size = 12
		weight = 4
	}

	separator
	{
		size = 1
		color = #3a2d22
		opacity = 100
	}
}
