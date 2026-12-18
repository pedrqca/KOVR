package br.dev.kovr.api.session;

import br.dev.kovr.api.common.BusinessRuleException;
import br.dev.kovr.api.common.ResourceNotFoundException;
import br.dev.kovr.api.config.CurrentUserProvider;
import br.dev.kovr.api.exercise.ExercicioRepository;
import br.dev.kovr.api.workoutplan.PlanoTreinoRepository;
import java.math.BigDecimal;
import java.time.Clock;
import java.time.LocalDate;
import java.util.List;
import java.util.UUID;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class SessaoTreinoService {
    private final SessaoTreinoRepository sessaoRepository;
    private final RegistroSerieRepository serieRepository;
    private final PlanoTreinoRepository planoRepository;
    private final ExercicioRepository exercicioRepository;
    private final CurrentUserProvider currentUserProvider;
    private final Clock businessClock;

    public SessaoTreinoService(SessaoTreinoRepository sessaoRepository, RegistroSerieRepository serieRepository,
            PlanoTreinoRepository planoRepository, ExercicioRepository exercicioRepository,
            CurrentUserProvider currentUserProvider, Clock businessClock) {
        this.sessaoRepository = sessaoRepository;
        this.serieRepository = serieRepository;
        this.planoRepository = planoRepository;
        this.exercicioRepository = exercicioRepository;
        this.currentUserProvider = currentUserProvider;
        this.businessClock = businessClock;
    }

    @Transactional
    public SessionDtos.SessionResponse start(SessionDtos.StartSessionRequest request) {
        if (request == null) {
            request = new SessionDtos.StartSessionRequest(null, null, null);
        }
        var userId = currentUserProvider.getCurrentUser().getId();
        if (request.planoId() != null
                && planoRepository.findByIdAndUsuarioId(request.planoId(), userId).isEmpty()) {
            throw new ResourceNotFoundException("Plano de treino não encontrado.");
        }
        var date = request.dataReferencia() != null ? request.dataReferencia() : LocalDate.now(businessClock);
        return SessaoMapper.toResponse(sessaoRepository.save(
                new SessaoTreino(userId, request.planoId(), date, request.observacoes())));
    }

    @Transactional(readOnly = true)
    public List<SessionDtos.SessionResponse> list(Integer month, Integer year) {
        if ((month == null) != (year == null)) {
            throw new IllegalArgumentException("Os filtros mês e ano devem ser informados juntos.");
        }
        var userId = currentUserProvider.getCurrentUser().getId();
        List<SessaoTreino> sessions;
        if (month == null) {
            sessions = sessaoRepository.findAllByUsuarioIdOrderByDataReferenciaDescIniciadoEmDesc(userId);
        } else {
            if (month < 1 || month > 12 || year < 1 || year > 9999) {
                throw new IllegalArgumentException("Mês ou ano inválido.");
            }
            var start = LocalDate.of(year, month, 1);
            sessions = sessaoRepository
                    .findAllByUsuarioIdAndDataReferenciaGreaterThanEqualAndDataReferenciaLessThanOrderByDataReferenciaDescIniciadoEmDesc(
                            userId, start, start.plusMonths(1));
        }
        return sessions.stream().map(SessaoMapper::toResponse).toList();
    }

    @Transactional(readOnly = true)
    public SessionDtos.SessionDetailResponse get(UUID id) {
        var session = findOwned(id);
        return SessaoMapper.toDetail(session, serieRepository.findAllBySessaoIdOrderByExercicioNomeAscNumeroSerieAsc(id));
    }

    @Transactional
    public SessionDtos.SessionResponse finish(UUID id) {
        var session = findOwned(id);
        if (session.isFinished()) {
            throw new BusinessRuleException("A sessão já foi finalizada.");
        }
        session.finish(calculateVolume(id));
        return SessaoMapper.toResponse(session);
    }

    @Transactional
    public void delete(UUID id) {
        sessaoRepository.delete(findOwned(id));
    }

    @Transactional
    public SessionDtos.SetResponse addSet(UUID sessionId, SessionDtos.CreateSetRequest request) {
        var session = findOwned(sessionId);
        ensureActive(session);
        var userId = currentUserProvider.getCurrentUser().getId();
        var exercise = exercicioRepository.findVisibleById(request.exercicioId(), userId)
                .orElseThrow(() -> new ResourceNotFoundException("Exercício não encontrado."));
        var saved = serieRepository.save(new RegistroSerie(session, exercise, request.numeroSerie(),
                request.cargaKg(), request.repeticoes(), request.rpe()));
        session.updateVolumeTotal(calculateVolume(sessionId));
        return toSetResponse(saved);
    }

    @Transactional
    public SessionDtos.SetResponse updateSet(UUID sessionId, UUID setId, SessionDtos.UpdateSetRequest request) {
        if (request.isEmpty()) {
            throw new BusinessRuleException("Informe ao menos um campo da série para atualizar.");
        }
        var session = findOwned(sessionId);
        var set = serieRepository.findByIdAndSessaoId(setId, sessionId)
                .orElseThrow(() -> new ResourceNotFoundException("Série não encontrada nesta sessão."));
        set.update(request.cargaKg(), request.repeticoes(), request.rpe(),
                Boolean.TRUE.equals(request.limparRpe()));
        session.updateVolumeTotal(calculateVolume(sessionId));
        return toSetResponse(set);
    }

    @Transactional
    public void deleteSet(UUID sessionId, UUID setId) {
        var session = findOwned(sessionId);
        ensureActive(session);
        var set = serieRepository.findByIdAndSessaoId(setId, sessionId)
                .orElseThrow(() -> new ResourceNotFoundException("Série não encontrada nesta sessão."));
        serieRepository.delete(set);
        session.updateVolumeTotal(calculateVolume(sessionId));
    }

    @Transactional(readOnly = true)
    public SessionDtos.SummaryResponse summary() {
        var sessions = sessaoRepository.findAllByUsuarioIdAndFinalizadoEmIsNotNull(
                currentUserProvider.getCurrentUser().getId());
        var dates = sessions.stream().map(SessaoTreino::getDataReferencia).distinct().sorted().toList();
        var totalVolume = sessions.stream().map(SessaoTreino::getVolumeTotal)
                .reduce(BigDecimal.ZERO, BigDecimal::add).setScale(2, java.math.RoundingMode.HALF_UP);
        return new SessionDtos.SummaryResponse(dates.size(), sessions.size(),
                currentStreak(dates), totalVolume);
    }

    private int currentStreak(List<LocalDate> dates) {
        if (dates.isEmpty()) return 0;
        var today = LocalDate.now(businessClock);
        var lastDate = dates.get(dates.size() - 1);
        if (!lastDate.equals(today) && !lastDate.equals(today.minusDays(1))) return 0;
        var streak = 0;
        var expected = lastDate;
        for (int index = dates.size() - 1; index >= 0; index--) {
            if (!dates.get(index).equals(expected)) break;
            streak++;
            expected = expected.minusDays(1);
        }
        return streak;
    }

    private SessaoTreino findOwned(UUID id) {
        var userId = currentUserProvider.getCurrentUser().getId();
        return sessaoRepository.findByIdAndUsuarioId(id, userId)
                .orElseThrow(() -> new ResourceNotFoundException("Sessão de treino não encontrada."));
    }

    private void ensureActive(SessaoTreino session) {
        if (session.isFinished()) {
            throw new BusinessRuleException("Não é possível alterar séries de uma sessão finalizada.");
        }
    }

    private BigDecimal calculateVolume(UUID sessionId) {
        return serieRepository.findAllBySessaoId(sessionId).stream()
                .map(set -> set.getCargaKg().multiply(BigDecimal.valueOf(set.getRepeticoes())))
                .reduce(BigDecimal.ZERO, BigDecimal::add)
                .setScale(2, java.math.RoundingMode.HALF_UP);
    }

    private SessionDtos.SetResponse toSetResponse(RegistroSerie set) {
        return new SessionDtos.SetResponse(set.getId(), set.getNumeroSerie(), set.getCargaKg(),
                set.getRepeticoes(), set.getRpe(), set.getConcluidaEm());
    }
}
