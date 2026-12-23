# AI-Economy

**[中文说明 / 中文版 README](README.zh-CN.md)**

A stock–flow consistent scenario simulator for tasks, capacity, effective demand, class distribution, and physical constraints under advanced artificial intelligence.

## Run the simulator

- **[Launch the English simulator](https://strelitziahy.github.io/AI-Economy/index-en.html)**
- **[启动中文模拟器](https://strelitziahy.github.io/AI-Economy/index.html)**

The same two files also work offline. Download [`index-en.html`](index-en.html) or [`index.html`](index.html), then open it directly in a modern browser. Each file embeds all JavaScript, CSS, model code, and charts; no server, package installation, network request, or external CDN is required.

> **Interpretive status:** this is a transparent, deterministic scenario laboratory, not a fitted forecasting model. It does not predict when advanced AI will arrive, assign probabilities to social collapse, or interpret sampled parameter intervals as statistical confidence intervals.

## What it does

- Separates frontier AI capability, firm adoption, technically feasible automation, and realized task automation.
- Combines automation with new-task creation, a commercialization-return test, and creative destruction.
- Computes actual output as the minimum of effective demand and five full-employment physical capacities.
- Distinguishes controlling owners, scarce experts, and general households.
- Separates paid employment from labor strictly required for current production, allowing on-the-job slack and adjustment lags.
- Tracks wages, working time, unemployment, labor share, class income, ownership, rents, profit, government debt, capital, energy, and material throughput.
- Provides six presets, a neutral baseline overlay, quarterly playback, SVG charts, fixed-seed sensitivity analysis, CSV/JSON/SVG export, and period-by-period accounting audits.
- Keeps Chinese and English numerical behavior identical by building both standalone editions from the same source modules.

## Model equations

The equations below describe the **implemented reduced-form model**, not merely its qualitative inspiration. The authoritative implementation is [`src/model.js`](src/model.js), with defaults and bounds in [`src/parameters.js`](src/parameters.js).

### 1. Time, normalization, and notation

The step length is quarterly, \(\Delta t=0.25\) years. Initial annual output and total population are normalized to one: \(Y_0=1\) and \(P_0=1\). The expert and general-household indices are \(j\in\{S,O\}\). \(\operatorname{clip}(x;a,b)\) denotes projection onto \([a,b]\), and \(\sigma(x)=(1+e^{-x})^{-1}\).

### 2. AI capability, adoption, and automation

Frontier capability grows exponentially, firm adoption follows a logistic recursion, and actual automation adjusts gradually toward a feasible target:

```math
A_{t+\Delta t}=A_t e^{g_A\Delta t},
\qquad
z_{t+\Delta t}=\left[1+\left(\frac1{z_t}-1\right)e^{-\lambda_z\Delta t}\right]^{-1},
```

```math
a_t^*=\bar a\,z_t\frac{A_t^{1.4}}{A_t^{1.4}+2^{1.4}},
\qquad
a_{t+\Delta t}=\operatorname{clip}\!\left(a_t+\lambda_a(a_t^*-a_t)\Delta t;0,\bar a\right).
```

The task coefficients for general and expert labor are

```math
f_O=\max(0.03,\,1-a+\nu_O n),
```

```math
f_S=\max(0.03,\,1-\rho_S a+\chi_S a+\nu_S n),
\qquad h_j=h_j^{base}f_j,
```

where \(n\) is new-industry activity, \(\rho_S\) is expert-task exposure relative to general tasks, \(\chi_S\) captures oversight and responsibility nodes, and \(\nu_j\) measures new-task creation.

### 3. Innovation and commercialization

Potential innovation is

```math
\widetilde J_t=\varepsilon_R A_t^{0.35}
\left(\frac{s_{RD}}{0.025}\right)^{0.6}
\left(\frac{L_{S,t}}{L_{S,0}}\right)^{0.2}
\left(\frac{E_t}{E_0}\right)^{0.1}
\max\!\left(0,1-\frac{n_t}{0.8}\right).
```

A new activity must also pass a commercial-return test. With demand-substitution share \(\chi_s\), entry cost \(F\), and previous-period output \(Y_{t-1}\),

```math
m_t=\sigma\!\left(80\left[(1-\chi_s)0.08Y_{t-1}-F\right]\right),
\qquad J_t=\widetilde J_t m_t,
```

```math
n_{t+\Delta t}=\operatorname{clip}\!\left[n_t+(J_t-\delta_n n_t)\Delta t;0,0.8\right].
```

\(J_t\) is commercially realized innovation. Only \((1-\chi_s)J_t\) enters as a net demand impulse; technological feasibility therefore does not automatically imply commercial viability or net new demand.

### 4. Five physical capacities and demand-constrained output

Full-employment capacity is

```math
Q_t=\min\left\{
A_{K,t}K_t,\;
\frac{B_{S,t}L_{S,t}\ell_{S,t}}{h_{S,t}},\;
\frac{B_{O,t}L_{O,t}\ell_{O,t}}{h_{O,t}},\;
\frac{E_t}{e_t},\;
\frac{R_t}{r_t}
\right\}.
```

Energy and material intensities evolve as

```math
e_t=e^{-\eta_Et}\frac{1+\iota_En_t}{1+\iota_En_0},
\qquad
r_t=e^{-\eta_Rt}\frac{1+\iota_Rn_t}{1+\iota_Rn_0},
```

with \(E_t=E_0e^{g_Et}\) and \(R_t=R_0e^{g_Rt}\). Desired demand and realized output are

```math
D_t=C_t^d+I_t^d+G_t^d,
\qquad
Y_t=\max(0,\min(D_t,Q_t)).
```

If \(D_t>0\), the rationing factor is \(\rho_t=Y_t/D_t\), and

```math
(C_t,I_t,G_t)=\rho_t(C_t^d,I_t^d,G_t^d).
```

Consequently, \(Y=C+I+G\) holds by construction, while unmet demand is separately recorded as \(\max(0,D-Y)\).

Class consumption is income-driven. For owners and experts, \(C_{j,t}^d=c_jY^d_{j,t-1}\). General-household desired consumption also includes one-half of the net innovation impulse relative to its initial baseline. The investment rate applied to capital is

```math
i_t^K=\operatorname{clip}\!\left[
\delta+g^T+0.025(u_{t-1}-u_0)
+0.12(r^{net,after\ tax}_{t-1}-r_0)
+0.50(J^{net}_t-J^{net}_0);0,0.25
\right],
```

where \(J^{net}=(1-\chi_s)J\), \(I_t^d=K_t i_t^K\), and \(G_t^d=(g_0+0.02\,reform)Y_{t-1}\).

### 5. Required labor, paid employment, and unemployment

Labor strictly required for production is

```math
N_{j,t}^{req}=\operatorname{clip}\!\left(\frac{h_{j,t}Y_t}{B_{j,t}\ell_{j,t}};0,L_{j,t}\right).
```

Paid employment adjusts toward \(N_{j,t}^{req}/\bar u_N\), but cannot fall below current required labor:

```math
N_{j,t+\Delta t}=\operatorname{clip}\!\left\{
\max\!\left[N_{j,t}^{req},\,
N_{j,t}+\lambda_N\left(\frac{N_{j,t}^{req}}{\bar u_N}-N_{j,t}\right)\Delta t\right];0,L_{j,t}
\right\}.
```

This separates productive labor requirements from paid employment. Unemployment is

```math
U_t=1-\frac{N_{S,t}+N_{O,t}}{L_{S,t}+L_{O,t}},
\qquad u_t=\frac{Y_t}{Q_t}.
```

### 6. Wage conflict and working time

The target labor share and target hourly-wage growth are

```math
\omega^*=\operatorname{clip}\!\left(\omega_0e^{0.15(\mathcal L-0.30)};0.35,0.75\right),
```

```math
g_t^{w*}=\chi_w\widehat g_{prod,t}
+\operatorname{clip}\!\left(\phi(e_{t-1}-e_0);-0.06,0.06\right)
+0.015(\mathcal L-0.30)
-0.25\ln\!\left(\frac{\omega_{t-1}}{\omega^*}\right).
```

Here \(\mathcal L\) denotes labor bargaining strength, and \(e\) is the employment rate. Wage-growth adjustment and hourly wages obey

```math
g_{t+\Delta t}^{w}=\operatorname{clip}\!\left[g_t^w+0.5(g_t^{w*}-g_t^w)\Delta t;-0.10,0.15\right],
\qquad
w_{t+\Delta t}=w_te^{g_{t+\Delta t}^{w}\Delta t}.
```

Working time converts part of the gap between productivity and output growth into leisure:

```math
g_t^\ell=\operatorname{clip}\!\left[-\tau_\ell\mathcal L\max(0,g_{prod,t-1}-g_{Y,t-1});-0.04,0.04\right],
```

```math
\ell_{t+\Delta t}=\operatorname{clip}\!\left(\ell_te^{g_t^\ell\Delta t};0.30,1.30\right).
```

### 7. Distribution, rents, and fiscal accounts

Total expert and general wages are \(W_j=w_j\ell_jN_j\). Property income and its decomposition are

```math
\Pi=Y-W_S-W_O,
\qquad
\Pi=\Pi_P+R_{IP}+R_E+R_R.
```

The rent weights are

```math
q_{IP}=0.24(1-policy),
\quad
q_E=0.05\left[1+2\max(0,D/Q_E-1)\right],
\quad
q_R=0.08\left[1+2\max(0,D/Q_R-1)\right].
```

They are scaled proportionally when their sum exceeds \(0.65\); \(\Pi_P\) is the residual productive profit. For household class \(j\), gross income is

```math
Y_j^g=W_j+\theta_j(\Pi+iB),
\qquad W_K=0,
```

where \(\theta_j\) is the class ownership share. Disposable income subtracts income and rent taxes and adds transfers:

```math
Y_j^d=Y_j^g-Tax_j^{income}-Tax_j^{rent}+T_j.
```

The fiscal deficit and private saving identity are

```math
Deficit=G+T+iB-Tax,
\qquad
S_{private}=\sum_jY_j^d-C=I+Deficit.
```

The reported Gini coefficient is calculated from the three class population shares and class mean disposable incomes using trapezoidal integration of the grouped Lorenz curve. It is a **between-group lower bound**, not an individual-income Gini coefficient.

### 8. Capital, debt, and ownership dynamics

Commercial innovation also scraps part of the old capital stock:

```math
K_{t+\Delta t}=\max\!\left(0.05,\,
K_t+\left[I_t-\delta K_t-\delta_{cd}J_tK_t\right]\Delta t\right),
```

```math
B_{t+\Delta t}=B_t+Deficit_t\Delta t,
\qquad
\theta_{K,t+\Delta t}=\operatorname{clip}(\theta_{K,t}-s_{own}\Delta t;0.05,1-\theta_S).
```

The general-household ownership share is \(\theta_O=1-\theta_K-\theta_S\), so social ownership transfers claims rather than destroying them.

### 9. Fixed-seed sensitivity analysis

The uncertainty view runs 80 deterministic samples with seed `20261223`. Pseudorandom standard-normal shocks \(\epsilon\) perturb

```math
g_A'=\operatorname{clip}(g_Ae^{0.35\epsilon};0,0.30),
\qquad
\lambda_z'=\operatorname{clip}(\lambda_ze^{0.25\epsilon};0.02,0.80),
```

```math
\chi_s'=\operatorname{clip}(\chi_s+0.08\epsilon;0,1),
\quad
g_E'=\operatorname{clip}(g_E+0.005\epsilon;-0.05,0.10),
\quad
g_R'=\operatorname{clip}(g_R+0.005\epsilon;-0.05,0.08).
```

The fan charts show the sample median and 10th/90th percentiles. These are **scenario-sensitivity bands**, not estimated predictive distributions or frequentist confidence intervals.

## Presets and outputs

| Preset | Main experiment |
| --- | --- |
| Neutral continuation | Gradual diffusion and institutional continuity |
| Accelerated AI | Faster capability, adoption, and task reorganization with weak reform |
| Shared prosperity | Rapid AI plus stronger working-time, tax, transfer, rent, and ownership reform |
| Resource scarcity | Negative energy/material supply growth and slower intensity decline |
| Human nodes | Stronger credential restrictions, oversight demand, and expert scarcity |
| Innovation investment | Higher R&D and commercialization, lower entry cost and demand substitution |

All parameters have neutral defaults. Outputs include \(Y,Q,D,u,U,\omega\), class disposable income, between-group Gini, paid and required labor, working time, capital, debt, profit, rents, energy/resource throughput, bottleneck identity, and accounting residuals.

## Development and verification

Requires a current Node.js runtime; there are no third-party runtime dependencies.

```bash
# Run all model, chart, standalone-file, and bilingual parity tests
node --test tests/*.test.js

# Rebuild the Chinese standalone file
node build-standalone.mjs

# Rebuild the English standalone file
node build-english.mjs

# Optional development preview at http://127.0.0.1:5173
node server.mjs
```

The English builder fails if Chinese characters or full-width punctuation remain in its output. Tests cover static identities, stock–flow closure, working time, social ownership, physical bottlenecks, grouped Gini, reproducible sensitivity analysis, all six presets, parameter validation, SVG paths, standalone syntax, and preservation of the Chinese edition.

## Repository layout

```text
index.html              Self-contained Chinese simulator
index-en.html           Self-contained English simulator
src/model.js            Shared dynamical system and sensitivity analysis
src/parameters.js       Parameters, defaults, bounds, and presets
src/charts.js           Native SVG charts and export
src/app.js              UI, playback, views, and data export
src/page.html           Chinese HTML source template
styles.css              Shared interface styles
build-standalone.mjs    Chinese single-file builder
build-english.mjs       English translation and single-file builder
tests/                  Node test suite
analysis.txt            Original Chinese research notes
```

## Scope and limitations

The model excludes private bank credit, asset-price revaluation, international trade, climate damages, endogenous price inflation, and a fully specified financial portfolio sector. Initial ratios are stylized advanced-economy anchors rather than a versioned econometric calibration. AI diffusion, automation ceilings, commercialization, new tasks, and institutional reforms remain explicit scenario assumptions. Use one mechanism at a time, inspect accounting audits, and compare several presets rather than treating a single path as a forecast.

## References

These works motivate mechanisms in the model; they do **not** imply that the reduced-form equations or parameter values above were estimated by those authors.

1. Acemoglu, D., & Restrepo, P. (2018). “The Race between Man and Machine: Implications of Technology for Growth, Factor Shares, and Employment.” *American Economic Review*, **108**(6), 1488–1542. [https://doi.org/10.1257/aer.20160696](https://doi.org/10.1257/aer.20160696). — Task displacement, reinstatement, factor shares, and employment.
2. Acemoglu, D., & Restrepo, P. (2019). “Automation and New Tasks: How Technology Displaces and Reinstates Labor.” *Journal of Economic Perspectives*, **33**(2), 3–30. [https://doi.org/10.1257/jep.33.2.3](https://doi.org/10.1257/jep.33.2.3). — Task-based displacement and new-task countermechanisms.
3. Bhaduri, A., & Marglin, S. (1990). “Unemployment and the Real Wage: The Economic Basis for Contesting Political Ideologies.” *Cambridge Journal of Economics*, **14**(4), 375–393. [https://doi.org/10.1093/oxfordjournals.cje.a035141](https://doi.org/10.1093/oxfordjournals.cje.a035141). — Wage-led/profit-led demand and distribution regimes.
4. Goodwin, R. M. (1967). “A Growth Cycle.” In C. H. Feinstein (ed.), *Socialism, Capitalism and Economic Growth: Essays Presented to Maurice Dobb*, 54–58. Cambridge University Press. — Employment–wage distributive conflict; the implementation adds a target-labor-share correction and adjustment bounds.
5. Aghion, P., & Howitt, P. (1992). “A Model of Growth Through Creative Destruction.” *Econometrica*, **60**(2), 323–351. [https://doi.org/10.2307/2951599](https://doi.org/10.2307/2951599). — Innovation and obsolescence of existing capital.
6. Kalecki, M. (1971). *Selected Essays on the Dynamics of the Capitalist Economy 1933–1970*. Cambridge University Press. — Effective demand, investment, and profit realization.
7. Godley, W., & Lavoie, M. (2007). *Monetary Economics: An Integrated Approach to Credit, Money, Income, Production and Wealth*. Palgrave Macmillan. — Stock–flow consistency; this repository implements a smaller real-economy subsystem rather than the full monetary model.

Bibliographic DOI metadata for references 1–3 and 5 were checked against Crossref and publisher records. The remaining books/chapter are cited without speculative DOI links.
