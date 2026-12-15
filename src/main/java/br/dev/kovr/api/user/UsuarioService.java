package br.dev.kovr.api.user;

import br.dev.kovr.api.common.BusinessRuleException;
import br.dev.kovr.api.config.CurrentUserProvider;
import br.dev.kovr.api.exercise.ExercicioRepository;
import br.dev.kovr.api.session.RegistroSerieRepository;
import br.dev.kovr.api.workoutplan.ItemPlanoTreinoRepository;
import java.util.UUID;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class UsuarioService {
    private final CurrentUserProvider currentUserProvider;
    private final UsuarioRepository usuarioRepository;
    private final PasswordEncoder passwordEncoder;
    private final RegistroSerieRepository registroSerieRepository;
    private final ItemPlanoTreinoRepository itemPlanoTreinoRepository;
    private final ExercicioRepository exercicioRepository;
    private final boolean securityEnabled;
    private final UUID defaultUserId;

    public UsuarioService(
            CurrentUserProvider currentUserProvider,
            UsuarioRepository usuarioRepository,
            PasswordEncoder passwordEncoder,
            RegistroSerieRepository registroSerieRepository,
            ItemPlanoTreinoRepository itemPlanoTreinoRepository,
            ExercicioRepository exercicioRepository,
            @Value("${kovr.security.enabled:true}") boolean securityEnabled,
            @Value("${kovr.default-user-id}") UUID defaultUserId) {
        this.currentUserProvider = currentUserProvider;
        this.usuarioRepository = usuarioRepository;
        this.passwordEncoder = passwordEncoder;
        this.registroSerieRepository = registroSerieRepository;
        this.itemPlanoTreinoRepository = itemPlanoTreinoRepository;
        this.exercicioRepository = exercicioRepository;
        this.securityEnabled = securityEnabled;
        this.defaultUserId = defaultUserId;
    }

    @Transactional(readOnly = true)
    public UserDtos.UserResponse getMe() {
        return UsuarioMapper.toResponse(currentUserProvider.getCurrentUser());
    }

    @Transactional
    public UserDtos.UserResponse updateMe(UserDtos.UpdateUserRequest request) {
        if (request.isEmpty()) {
            throw new BusinessRuleException("Informe ao menos uma preferência para atualizar.");
        }
        var usuario = currentUserProvider.getCurrentUser();
        if (request.temaPreferido() != null) {
            usuario.setTemaPreferido(request.temaPreferido());
        }
        if (request.descansoPadraoSeg() != null) {
            usuario.setDescansoPadraoSeg(request.descansoPadraoSeg());
        }
        return UsuarioMapper.toResponse(usuario);
    }

    @Transactional
    public void deleteMe(UserDtos.DeleteAccountRequest request) {
        var usuario = currentUserProvider.getCurrentUser();
        if (!securityEnabled
                && (usuario.getId().equals(defaultUserId)
                || usuario.getEmail().equalsIgnoreCase("local@kovr.dev"))) {
            throw new BusinessRuleException("A conta local padrão não pode ser excluída.");
        }
        if (usuario.getPasswordHash() == null
                || !passwordEncoder.matches(request.senhaAtual(), usuario.getPasswordHash())) {
            throw new IllegalArgumentException("Senha atual incorreta.");
        }

        var usuarioId = usuario.getId();
        registroSerieRepository.deleteAllByUsuarioId(usuarioId);
        itemPlanoTreinoRepository.deleteAllByUsuarioId(usuarioId);
        exercicioRepository.deleteCustomExercisesByUsuarioId(usuarioId);
        usuarioRepository.delete(usuario);
    }
}
