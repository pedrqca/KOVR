package br.dev.kovr.api.session;

import jakarta.validation.Valid;
import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import java.util.List;
import java.util.UUID;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/v1/sessions")
@SecurityRequirement(name = "BearerAuth")
public class SessaoTreinoController {
    private final SessaoTreinoService sessaoService;

    public SessaoTreinoController(SessaoTreinoService sessaoService) {
        this.sessaoService = sessaoService;
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public SessionDtos.SessionResponse start(
            @Valid @RequestBody(required = false) SessionDtos.StartSessionRequest request) {
        return sessaoService.start(request);
    }

    @GetMapping
    public List<SessionDtos.SessionResponse> list(
            @RequestParam(required = false) Integer month,
            @RequestParam(required = false) Integer year) {
        return sessaoService.list(month, year);
    }

    @GetMapping("/summary")
    public SessionDtos.SummaryResponse summary() { return sessaoService.summary(); }

    @GetMapping("/{id}")
    public SessionDtos.SessionDetailResponse get(@PathVariable UUID id) { return sessaoService.get(id); }

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void delete(@PathVariable UUID id) { sessaoService.delete(id); }

    @PatchMapping("/{id}/finish")
    public SessionDtos.SessionResponse finish(@PathVariable UUID id) { return sessaoService.finish(id); }

    @PostMapping("/{sessionId}/sets")
    @ResponseStatus(HttpStatus.CREATED)
    public SessionDtos.SetResponse addSet(@PathVariable UUID sessionId,
            @Valid @RequestBody SessionDtos.CreateSetRequest request) {
        return sessaoService.addSet(sessionId, request);
    }

    @PatchMapping("/{sessionId}/sets/{setId}")
    public SessionDtos.SetResponse updateSet(@PathVariable UUID sessionId, @PathVariable UUID setId,
            @Valid @RequestBody SessionDtos.UpdateSetRequest request) {
        return sessaoService.updateSet(sessionId, setId, request);
    }

    @DeleteMapping("/{sessionId}/sets/{setId}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void deleteSet(@PathVariable UUID sessionId, @PathVariable UUID setId) {
        sessaoService.deleteSet(sessionId, setId);
    }
}
