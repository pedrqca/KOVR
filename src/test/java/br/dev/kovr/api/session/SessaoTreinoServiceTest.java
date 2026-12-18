package br.dev.kovr.api.session;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;
import static org.mockito.ArgumentMatchers.any;

import br.dev.kovr.api.config.CurrentUserProvider;
import br.dev.kovr.api.exercise.Exercicio;
import br.dev.kovr.api.exercise.ExercicioRepository;
import br.dev.kovr.api.user.Usuario;
import br.dev.kovr.api.workoutplan.PlanoTreinoRepository;
import java.math.BigDecimal;
import java.time.Clock;
import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneId;
import java.util.List;
import java.util.Optional;
import java.util.UUID;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

@ExtendWith(MockitoExtension.class)
class SessaoTreinoServiceTest {
    @Mock
    private SessaoTreinoRepository sessaoRepository;
    @Mock
    private RegistroSerieRepository serieRepository;
    @Mock
    private PlanoTreinoRepository planoRepository;
    @Mock
    private ExercicioRepository exercicioRepository;
    @Mock
    private CurrentUserProvider currentUserProvider;

    private final UUID userId = UUID.randomUUID();
    private final Clock businessClock = Clock.fixed(
            Instant.parse("2026-12-15T00:30:00Z"), ZoneId.of("America/Sao_Paulo"));
    private SessaoTreinoService service;
    private SessaoTreino session;

    @BeforeEach
    void setUp() {
        service = new SessaoTreinoService(sessaoRepository, serieRepository, planoRepository,
                exercicioRepository, currentUserProvider, businessClock);
        session = new SessaoTreino(userId, null, LocalDate.of(2026, 12, 14), null);
    }

    @Test
    void finishSumsLoadTimesRepetitions() {
        var sessionId = session.getId();
        var user = mock(Usuario.class);
        when(user.getId()).thenReturn(userId);
        when(currentUserProvider.getCurrentUser()).thenReturn(user);
        when(sessaoRepository.findByIdAndUsuarioId(sessionId, userId)).thenReturn(Optional.of(session));
        var exercise = new Exercicio(null, "Supino", "Peito", null);
        var sets = List.of(
                new RegistroSerie(session, exercise, 1, new BigDecimal("100.00"), 10, null),
                new RegistroSerie(session, exercise, 2, new BigDecimal("20.00"), 5, null));
        when(serieRepository.findAllBySessaoId(sessionId)).thenReturn(sets);

        var response = service.finish(sessionId);

        assertEquals(new BigDecimal("1100.00"), response.volumeTotal());
        assertNotNull(response.finalizadoEm());
    }

    @Test
    void deleteRemovesOwnedSession() {
        var user = mock(Usuario.class);
        when(user.getId()).thenReturn(userId);
        when(currentUserProvider.getCurrentUser()).thenReturn(user);
        when(sessaoRepository.findByIdAndUsuarioId(session.getId(), userId)).thenReturn(Optional.of(session));

        service.delete(session.getId());

        verify(sessaoRepository).delete(session);
    }

    @Test
    void updateSetOnFinishedSessionRecalculatesStoredVolume() {
        var sessionId = session.getId();
        session.finish(new BigDecimal("150.00"));
        var user = mock(Usuario.class);
        when(user.getId()).thenReturn(userId);
        when(currentUserProvider.getCurrentUser()).thenReturn(user);
        when(sessaoRepository.findByIdAndUsuarioId(sessionId, userId)).thenReturn(Optional.of(session));
        var exercise = new Exercicio(null, "Supino", "Peito", null);
        var editedSet = new RegistroSerie(session, exercise, 1, new BigDecimal("10.00"), 10,
                new BigDecimal("6.0"));
        var otherSet = new RegistroSerie(session, exercise, 2, new BigDecimal("10.00"), 5, null);
        when(serieRepository.findByIdAndSessaoId(editedSet.getId(), sessionId)).thenReturn(Optional.of(editedSet));
        when(serieRepository.findAllBySessaoId(sessionId)).thenReturn(List.of(editedSet, otherSet));

        var response = service.updateSet(sessionId, editedSet.getId(),
                new SessionDtos.UpdateSetRequest(new BigDecimal("20.00"), 8, new BigDecimal("8.5"), false));

        assertEquals(new BigDecimal("20.00"), response.cargaKg());
        assertEquals(8, response.repeticoes());
        assertEquals(new BigDecimal("8.5"), response.rpe());
        assertEquals(new BigDecimal("210.00"), session.getVolumeTotal());

        var cleared = service.updateSet(sessionId, editedSet.getId(),
                new SessionDtos.UpdateSetRequest(null, null, null, true));

        assertNull(cleared.rpe());
        assertEquals(new BigDecimal("210.00"), session.getVolumeTotal());
    }

    @Test
    void addSetOnActiveSessionKeepsStoredVolumeUpToDate() {
        var sessionId = session.getId();
        var user = mock(Usuario.class);
        when(user.getId()).thenReturn(userId);
        when(currentUserProvider.getCurrentUser()).thenReturn(user);
        when(sessaoRepository.findByIdAndUsuarioId(sessionId, userId)).thenReturn(Optional.of(session));
        var exercise = new Exercicio(null, "Supino", "Peito", null);
        when(exercicioRepository.findVisibleById(any(), any())).thenReturn(Optional.of(exercise));
        var saved = new RegistroSerie(session, exercise, 1, new BigDecimal("40.00"), 10, null);
        when(serieRepository.save(any(RegistroSerie.class))).thenReturn(saved);
        when(serieRepository.findAllBySessaoId(sessionId)).thenReturn(List.of(saved));

        service.addSet(sessionId, new SessionDtos.CreateSetRequest(
                UUID.randomUUID(), 1, new BigDecimal("40.00"), 10, null));

        assertEquals(new BigDecimal("400.00"), session.getVolumeTotal());
    }

    @Test
    void monthAndYearMustBeProvidedTogether() {
        assertThrows(IllegalArgumentException.class, () -> service.list(12, null));
    }

    @Test
    void startWithoutRequestUsesBusinessDateAtLateBrasiliaHour() {
        var user = mock(Usuario.class);
        when(user.getId()).thenReturn(userId);
        when(currentUserProvider.getCurrentUser()).thenReturn(user);
        when(sessaoRepository.save(any(SessaoTreino.class)))
                .thenAnswer(invocation -> invocation.getArgument(0));

        var response = service.start(null);

        assertEquals(LocalDate.of(2026, 12, 14), response.dataReferencia());
    }

    @Test
    void summaryUsesBusinessDateAcrossUtcMidnightForCurrentStreak() {
        var user = mock(Usuario.class);
        when(user.getId()).thenReturn(userId);
        when(currentUserProvider.getCurrentUser()).thenReturn(user);
        var olderSession = new SessaoTreino(userId, null, LocalDate.of(2026, 12, 12), null);
        var yesterdaySession = new SessaoTreino(userId, null, LocalDate.of(2026, 12, 13), null);
        olderSession.finish(BigDecimal.ZERO);
        yesterdaySession.finish(BigDecimal.ZERO);
        when(sessaoRepository.findAllByUsuarioIdAndFinalizadoEmIsNotNull(userId))
                .thenReturn(List.of(olderSession, yesterdaySession));

        var response = service.summary();

        assertEquals(2, response.sequenciaAtual());
    }
}
