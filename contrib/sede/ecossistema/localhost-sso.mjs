// SÓ NO AMBIENTE LOCAL: faz o `localhost:8080` de DENTRO do `play` chegar ao Keycloak da máquina.
//
// O navegador e o `play` têm de enxergar o Keycloak pelo MESMO endereço (`http://localhost:8080`),
// porque ele é o `iss` dos tokens. Dentro do container, `localhost` é o próprio container.
//
// ⚠️ RODA DENTRO DO `play` (STARTUP_COMMAND), e não num container vizinho: um vizinho com
// `network_mode: service:play` fica preso à rede antiga quando o `play` é recriado, e o login
// quebra com 500 em /login-screen (ECONNREFUSED 127.0.0.1:8080). Aqui ele nasce e morre junto.
//
// Em produção o emissor é HTTPS público, igual para todos, e isto não existe.
import net from "node:net";

const porta = Number(process.env.SSO_PORTA ?? 8080);
const destino = process.env.SSO_DESTINO ?? "host.docker.internal";

net.createServer((entrada) => {
    const saida = net.connect(porta, destino);
    entrada.pipe(saida).pipe(entrada);
    saida.on("error", () => entrada.destroy());
    entrada.on("error", () => saida.destroy());
}).listen(porta, "127.0.0.1", () => console.info(`localhost-sso: 127.0.0.1:${porta} -> ${destino}:${porta}`));
