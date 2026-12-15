package br.dev.kovr.api.workoutplan;

import jakarta.validation.Valid;
import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import java.util.List;
import java.util.UUID;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/v1/workout-plans")
@SecurityRequirement(name = "BearerAuth")
public class PlanoTreinoController {
    private final PlanoTreinoService planoService;

    public PlanoTreinoController(PlanoTreinoService planoService) {
        this.planoService = planoService;
    }

    @GetMapping
    public List<PlanDtos.PlanResponse> list() { return planoService.list(); }

    @GetMapping("/{id}")
    public PlanDtos.PlanResponse get(@PathVariable UUID id) { return planoService.get(id); }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public PlanDtos.PlanResponse create(@Valid @RequestBody PlanDtos.PlanRequest request) {
        return planoService.create(request);
    }

    @PutMapping("/{id}")
    public PlanDtos.PlanResponse update(@PathVariable UUID id, @Valid @RequestBody PlanDtos.PlanRequest request) {
        return planoService.update(id, request);
    }

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void delete(@PathVariable UUID id) { planoService.delete(id); }
}
