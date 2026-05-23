package studio

type Module struct {
	Handler *Handler
}

func NewModule() *Module {
	registry := NewRegistry()
	service := NewService(registry)

	handler := NewHandler(
		service,
		registry,
	)

	return &Module{
		Handler: handler,
	}
}
