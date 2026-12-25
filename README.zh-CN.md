# AI-Economy：先进人工智能条件下的政治经济学动力学模拟器

**[English README / 英文说明](README.md)**

这是一个研究任务、产能、有效需求、阶级分配与物质约束的存量—流量一致情景模拟器。

## 直接运行

- **[启动中文模拟器](https://strelitziahy.github.io/AI-Economy/index.html)**
- **[Launch the English simulator](https://strelitziahy.github.io/AI-Economy/index-en.html)**

两个文件也都可以离线使用。下载 [`index.html`](index.html) 或 [`index-en.html`](index-en.html) 后，直接用现代浏览器打开即可。每个文件都内嵌全部 JavaScript、CSS、模型和图表代码，不需要服务器、安装依赖、网络请求或外部 CDN。

> **解释边界：**这是一个透明、确定性的情景实验室，不是经过拟合的预测模型。它不预测强人工智能出现的年份，不输出社会崩溃概率，也不把参数抽样区间解释为统计置信区间。

## 功能概览

- 区分前沿 AI 能力、企业采用、技术可行自动化与实际任务自动化。
- 将自动化与新任务创造、商业化收益检验和创造性破坏结合。
- 实际产出由有效需求与五类满负荷物质产能的最小项共同决定。
- 区分控制性所有者、稀缺专家和一般家庭。
- 区分带薪就业与当前生产严格需要的劳动，以表示在岗闲置和调整滞后。
- 跟踪工资、工时、失业、劳动份额、阶级收入、所有权、租金、利润、政府债务、资本、能源与材料吞吐。
- 提供六种预设、中性基准叠加、季度播放、SVG 图表、固定种子敏感性分析、CSV/JSON/SVG 导出和逐期核算审计。
- 中英文单文件均由同一组源码构建，保证数值行为一致。

## 计算流程总览

[![AI-Economy 关键量计算流程与反馈](AI-Economy-flowchart.png)](AI-Economy-flowchart.png)

图中只保留符号而不展示计算公式：彩色实线表示同期决定或约束，蓝色粗线串联需求、产能与产出，橙色虚线表示跨期反馈或状态回接。

[查看高清 PNG](AI-Economy-flowchart.png) · [下载可编辑 SVG](AI-Economy-flowchart.svg)

## 模型公式

以下公式描述的是**实际实现的简约形式模型**，而非仅列出理论灵感。权威实现见 [`src/model.js`](src/model.js)，默认值与取值范围见 [`src/parameters.js`](src/parameters.js)。数学符号是源码中描述性变量名的文档简写，并不表示另一套模型。除明确说明为基期校准锚点的数值外，方程中的数值系数均为透明可调的情景选择，而不是计量估计结果。

### 1. 时间、阶级、单位与符号

模型采用季度步长，$`\Delta t=0.25`$ 年。基期年产出与总人口均归一化为 1：$`Y_0=1`$、$`P_0=1`$。阶级指标为 $`c\in\lbrace K,S,O\rbrace`$，依次表示控制性所有者、稀缺专家和一般家庭。只有后两者提供生产劳动，劳动指标为 $`j\in\lbrace S,O\rbrace`$；控制性所有者在模型中没有工资收入。

产出 $`Y`$、消费 $`C`$、投资 $`I`$、政府支出 $`G`$ 和商业化创新 $`J`$ 均为年化流量，资本 $`K`$ 和政府债务 $`B`$ 则为存量。因此，季度存量更新要把流量乘以 $`\Delta t`$。记号 $`t-\Delta t`$ 始终表示上一季度。$`\mathrm{clip}(x;a,b)`$ 表示把 $`x`$ 投影到区间 $`[a,b]`$，$`\sigma(x)=(1+e^{-x})^{-1}`$ 是介于 0 和 1 之间的平滑权重。

### 2. 基期状态与校准

基期产能利用率为 $`u_0`$，所以满负荷物质产能为 $`Q_0=Y_0/u_0`$。资本产出比 $`k_K`$ 与基期债务产出比 $`b_0`$ 分别确定 $`K_0`$ 和 $`B_0`$。前沿 AI 能力从 $`A_0=1`$ 开始，新产业活动从 $`n_0=0.03`$ 开始，企业初始采用率为 $`z_0`$，初始任务暴露率为 $`\xi_0`$。给定长期自动化上限 $`\bar a`$，初始实际自动化程度校准为

$$
Q_0=\frac1{u_0},\qquad K_0=k_K,\qquad B_0=b_0,\qquad
a_0=\mathrm{clip}(0.25\xi_0z_0;0,\bar a).
$$

最后一式把初始暴露率与采用率转换为较小的已实现自动化份额，并不把技术暴露解释为失业概率。

控制性所有者的人口份额 $`P_K`$ 固定。初始专家劳动供给 $`L_{S,0}`$ 与一般劳动供给 $`L_{O,0}`$ 分别等于两组人口份额，因此

$$
L_{S,0}+L_{O,0}=1-P_K.
$$

初始失业率 $`U_0`$、劳动收入份额 $`\omega_0`$ 和专家工资溢价共同决定初始就业与工资总额。初始消费、投资 $`I_0`$ 和政府支出 $`G_0`$ 之和等于 $`Y_0`$。基准积累趋势 $`g^T`$ 用于一致化初始投资和目标初始财政赤字，但**不会**把后续产出增长锁定为外生路径。

机器、专家劳动、一般劳动、能源和材料产能分别初始化为 $`1.03Q_0`$、$`1.01Q_0`$、$`1.01Q_0`$、$`1.02Q_0`$ 和 $`Q_0`$，再据此校准基期任务系数。初始税率尺度和一般家庭消费倾向同样由基期支出与财政结构校准，而不是由时间序列估计得到。

### 3. AI 能力、采用、自动化与劳动增强

前沿能力 $`A_t`$ 按连续年增速 $`g_A`$ 增长，企业采用率 $`z_t`$ 以速度 $`\lambda_z`$ 服从 Logistic 递推。实际任务自动化 $`a_t`$ 以速度 $`\lambda_a`$ 向技术可行目标 $`a_t^{\ast}`$ 调整，且不能超过 $`\bar a`$：

$$
A_{t+\Delta t}=A_t e^{g_A\Delta t},
\qquad
z_{t+\Delta t}=\left[1+\left(\frac1{z_t}-1\right)e^{-\lambda_z\Delta t}\right]^{-1},
$$

$$
a_{t+\Delta t}^{\ast}=\bar a\,z_{t+\Delta t}\frac{A_{t+\Delta t}^{1.4}}{A_{t+\Delta t}^{1.4}+2^{1.4}},
\qquad
a_{t+\Delta t}=\mathrm{clip}\!\left(a_t+\lambda_a(a_{t+\Delta t}^{\ast}-a_t)\Delta t;0,\bar a\right).
$$

这组关系区分三个环节：前沿技术可以先进步，企业随后采用，而采用之后还需要重组任务。每一步都用刚刚更新的能力和采用率计算目标，实际自动化则从上一期数值出发滞后调整。

对生产劳动 $`j`$，$`f_j`$ 是任务需求乘数。$`h_j^{base}`$ 是 $`f_j=1`$ 时的基准劳动需求系数，按初始劳动产能校准；二者乘积 $`h_j=h_j^{base}f_j`$ 是在考虑劳动增强和工时之前的单位产出劳动需求。$`\rho_S`$ 是专家任务相对于一般任务的可自动化比例，$`\chi_S`$ 表示监督与责任节点需求，$`\nu_j`$ 衡量单位新产业活动 $`n_t`$ 带来的新任务：

$$
f_{O,t}=\max(0.03,\,1-a_t+\nu_On_t),
$$

$$
f_{S,t}=\max(0.03,\,1-\rho_Sa_t+\chi_Sa_t+\nu_Sn_t),
\qquad h_{j,t}=h_j^{base}f_{j,t}.
$$

自动化减少既有任务需求，监督责任和新产业则创造人类任务。下限 $`0.03`$ 防止这一简约模型中的劳动需求完全消失。

AI 还会提高每单位资本或劳动所带来的有效产出。资本生产率 $`A_{K,t}`$ 和劳动增强 $`\Lambda_{j,t}`$ 使用经过采用率加权的 AI 增速 $`g_Az_t`$：

$$
\begin{aligned}
A_{K,t}&=A_{K,t-\Delta t}e^{(0.005+0.15g_Az_t)\Delta t},\\
\Lambda_{S,t}&=\Lambda_{S,t-\Delta t}e^{(0.010+0.20g_Az_t)\Delta t},\\
\Lambda_{O,t}&=\Lambda_{O,t-\Delta t}e^{(0.010+0.25g_Az_t)\Delta t}.
\end{aligned}
$$

常数项表示温和的非 AI 技术进步。增强机制提高单位投入的有效产出，自动化机制则改变所需的人类任务数量；二者相关但并不相同。

### 4. 创新与商业化

潜在创新形成率 $`\widetilde J_t`$ 取决于研发效率 $`\varepsilon_R`$、研发支出占比 $`s_{RD}`$、专家劳动 $`L_{S,t}`$、能源供给 $`E_t`$，以及由新产业活动 $`n_t`$ 距上限 $`0.8`$ 的程度所表示的剩余创新机会：

$$
\widetilde J_t=\varepsilon_R A_t^{0.35}
\left(\frac{s_{RD}}{0.025}\right)^{0.6}
\left(\frac{L_{S,t}}{L_{S,0}}\right)^{0.2}
\left(\frac{E_t}{E_0}\right)^{0.1}
\max\!\left(0,1-\frac{n_t}{0.8}\right).
$$

各指数是情景弹性：更多 AI、研发、专家或能源会提高潜在创新，而最后一个因子表示新产业活动接近上限时，好点子越来越难发现。研发已经包含在投资或政府支出中，不会再次重复计入需求。

商业化是**平滑的软收益检验**，不是非此即彼的硬门槛。设新产业替代旧需求的比例为 $`s_{sub}`$，进入成本为 $`F`$，商业化权重为 $`m_t`$。使用上一季度产出 $`Y_{t-\Delta t}`$，有

$$
m_t=\sigma\!\left(80\left[(1-s_{sub})0.08Y_{t-\Delta t}-F\right]\right),
\qquad J_t=\widetilde J_t m_t.
$$

其中 $`(1-s_{sub})0.08Y_{t-\Delta t}`$ 是情景设定的预期净收益度量。它高于进入成本时，$`m_t`$ 接近 1；低于成本时接近 0；二者相等时为 0.5。系数 $`80`$ 控制过渡的陡峭程度，$`0.08`$ 把需求规模换算为收益度量，二者都不是计量估计值。$`J_t`$ 是已经实现商业化的创新。

新产业活动随 $`J_t`$ 累积，以速率 $`\delta_n`$ 衰减，并以 $`0.8`$ 为上限：

$$
n_{t+\Delta t}=\mathrm{clip}\!\left[n_t+(J_t-\delta_nn_t)\Delta t;0,0.8\right].
$$

只有 $`J_t^{net}=(1-s_{sub})J_t`$ 作为净创新脉冲进入需求机制。因此，技术可行性不一定转化为商业生产，总创新活动也不一定形成等量的净新增需求。

### 5. 物质产能、有效需求与配给

满负荷物质产能 $`Q_t`$ 受机器资本 $`K_t`$、专家和一般劳动供给 $`L_{j,t}`$、每名就业者年工时指数 $`\ell_{j,t}`$、劳动需求系数 $`h_{j,t}`$、能源供给 $`E_t`$ 和材料流量 $`M_t`$ 约束。能源与材料强度分别为 $`\kappa_{E,t}`$ 和 $`\kappa_{M,t}`$：

$$
Q_t=\min\left\lbrace
A_{K,t}K_t,\;
\frac{\Lambda_{S,t}L_{S,t}\ell_{S,t}}{h_{S,t}},\;
\frac{\Lambda_{O,t}L_{O,t}\ell_{O,t}}{h_{O,t}},\;
\frac{E_t}{\kappa_{E,t}},\;
\frac{M_t}{\kappa_{M,t}}
\right\rbrace.
$$

取最小值表示最短缺的必要投入约束整个生产过程。例如，机器充足不能弥补能源不足或专家劳动缺失。

能源与材料供给分别按连续年增速 $`g_E`$ 和 $`g_M`$ 变化。其强度分别以基准速率 $`\eta_E`$ 和 $`\eta_M`$ 下降，而 $`\iota_E`$、$`\iota_M`$ 衡量新产业如何改变单位产出的投入需求：

$$
E_t=E_0e^{g_Et},\qquad M_t=M_0e^{g_Mt},
$$

$$
\kappa_{E,t}=e^{-\eta_Et}\frac{1+\iota_En_t}{1+\iota_En_0},
\qquad
\kappa_{M,t}=e^{-\eta_Mt}\frac{1+\iota_Mn_t}{1+\iota_Mn_0}.
$$

强度下降意味着单位产出需要更少能源或材料。正的新产业系数表示新产业更加耗费相应投入，可能抵消甚至逆转这种节约。

意愿消费、投资和政府支出以上标 $`d`$ 标记，三者之和为有效需求 $`D_t`$。实际产出取需求与物质产能中的较小者：

$$
D_t=\max(0,C_t^d+I_t^d+G_t^d),
\qquad
Y_t=\max(0,\min(D_t,Q_t)).
$$

需求不足会使产能闲置，物质瓶颈则使全部意愿支出无法转化为实际产出。外层非负约束防止极端收入路径中的负意愿消费使总需求变为负数。若 $`D_t>0`$，统一配给系数为 $`\rho_t=Y_t/D_t`$：

$$
(C_t,I_t,G_t)=\rho_t(C_t^d,I_t^d,G_t^d).
$$

按比例配给使 $`Y_t=C_t+I_t+G_t`$ 按构造成立。未满足需求 $`\max(0,D_t-Y_t)`$ 单独记录，不被当作已实现产出。

所有者与专家的意愿消费是其上一季度可支配收入 $`Y_{c,t-\Delta t}^{disp}`$ 的固定比例 $`c_c`$。一般家庭的消费倾向 $`c_O`$ 由基期支出结构校准并限制在 $`[0.05,0.995]`$；其意愿需求还包含净创新脉冲相对初始值差额的一半：

$$
C_{c,t}^d=c_cY_{c,t-\Delta t}^{disp}\quad(c=K,S),
$$

$$
C_{O,t}^d=\max\!\left\lbrace0,\,
c_OY_{O,t-\Delta t}^{disp}
+\frac12(J_t^{net}-J_0^{net})Y_{t-\Delta t}\right\rbrace.
$$

这些行为规则表示消费对收入的响应滞后一个季度，并保证一般家庭的意愿消费不为负。

投资率 $`i_t^K`$ 响应产能利用率 $`u_t=Y_t/Q_t`$、上一季度生产性资本的税后净回报 $`r_t^{net,\tau}`$ 及其初始值 $`r_0^{net,\tau}`$，以及净创新脉冲。$`\delta`$ 是折旧率，$`g^T`$ 是基准积累趋势，$`\mathcal R`$ 是分配改革强度，$`g_0=G_0/Y_0`$ 是基期政府支出占比：

$$
i_t^K=\mathrm{clip}\!\left[
\delta+g^T+0.025(u_{t-\Delta t}-u_0)
+0.12(r_{t-\Delta t}^{net,\tau}-r_0^{net,\tau})
+0.50(J_t^{net}-J_0^{net});0,0.25
\right],
$$

$$
I_t^d=\max(0,K_ti_t^K),
\qquad
G_t^d=\max\!\left(0,(g_0+0.02\mathcal R)Y_{t-\Delta t}\right).
$$

利用率、回报和净创新越高，投资越强；折旧与趋势增长共同确定投资基准。政府意愿支出随上一季度产出变化，并随分配改革温和提高。这里的回报是扣除租金、折旧和所有者所得税后的生产性利润除以资本，其完整核算见下文。

### 6. 所需劳动、带薪就业与失业

严格生产所需就业 $`N_{j,t}^{req}`$ 是在考虑任务需求、劳动增强和工时之后，完成当前产出所需的劳动：

$$
N_{j,t}^{req}=\mathrm{clip}\!\left(\frac{h_{j,t}Y_t}{\Lambda_{j,t}\ell_{j,t}};0,L_{j,t}\right).
$$

由于企业可以保留在岗闲置，带薪就业 $`N_{j,t}`$ 不必等于这一最低需求。基期“所需劳动／带薪就业”比例 $`\bar u_N`$ **不是**失业率。它用于确定就业目标 $`\widetilde N_{j,t}`$，$`\lambda_N`$ 则控制季度调整速度：

$$
\widetilde N_{j,t}=\mathrm{clip}\!\left(\frac{N_{j,t}^{req}}{\bar u_N};0,L_{j,t}\right),
$$

$$
N_{j,t}=\mathrm{clip}\!\left\lbrace
\max\!\left[N_{j,t}^{req},\,
N_{j,t-\Delta t}+\lambda_N(\widetilde N_{j,t}-N_{j,t-\Delta t})\Delta t\right];0,L_{j,t}
\right\rbrace.
$$

当前生产的最低用工立即得到满足，而带薪就业向更宽松目标的移动是渐进的。就业不能低于生产所需劳动，也不能超过劳动供给。初始值为 $`N_{j,0}=L_{j,0}(1-U_0)`$。

各劳动组失业率为 $`U_{j,t}=\mathrm{clip}(1-N_{j,t}/L_{j,t};0,0.98)`$，总失业率 $`U_t`$ 是按劳动供给加权的平均值；$`u_t`$ 仍表示产能利用率：

$$
U_t=\mathrm{clip}\!\left(\frac{U_{S,t}L_{S,t}+U_{O,t}L_{O,t}}{L_{S,t}+L_{O,t}};0,0.98\right),
\qquad u_t=\frac{Y_t}{Q_t}.
$$

$`0.98`$ 的上限防止极端情景中的失业率状态达到 $`100\%`$。因此，模型区分技术上的劳动节约与最终失业：劳动节约可以表现为就业减少、工时缩短、产出提高，或三者的组合。

### 7. 工资冲突、工时与专家供给

$`w_{j,t}`$ 是小时工资，$`\ell_{j,t}`$ 是每名就业者的年工时，总工资为 $`W_{j,t}=w_{j,t}\ell_{j,t}N_{j,t}`$。在总带薪工时和产出为正时，劳动生产率 $`p_t`$ 等于产出除以总带薪工时：

$$
p_t=\frac{Y_t}{N_{S,t}\ell_{S,t}+N_{O,t}\ell_{O,t}},
\qquad
\omega_t=\frac{W_{S,t}+W_{O,t}}{Y_t},
$$

其中 $`\omega_t`$ 是实际劳动收入份额。

在上一季度数值为正时，平滑后的年化生产率增速 $`\widehat g_{p,t}`$ 与产出增速 $`\widehat g_{Y,t}`$ 按最新季度增速更新：

$$
\begin{aligned}
\widehat g_{p,t}&=\widehat g_{p,t-\Delta t}+0.35\left[\frac{p_t/p_{t-\Delta t}-1}{\Delta t}-\widehat g_{p,t-\Delta t}\right],\\
\widehat g_{Y,t}&=\widehat g_{Y,t-\Delta t}+0.35\left[\frac{Y_t/Y_{t-\Delta t}-1}{\Delta t}-\widehat g_{Y,t-\Delta t}\right].
\end{aligned}
$$

二者的初始值均为 $`g^T`$。平滑处理避免单个季度的波动完全决定工资和工时行为。

目标劳动份额 $`\omega^{\ast}`$ 随劳工议价强度 $`\mathcal L`$ 相对中性值 $`0.30`$ 的提高而上升：

$$
\omega^{\ast}=\mathrm{clip}\!\left(\omega_0e^{0.15(\mathcal L-0.30)};0.35,0.75\right).
$$

对每个劳动组 $`j`$，令就业率 $`x_{j,t}=1-U_{j,t}`$，其初始值为 $`x_{j,0}=1-U_0`$。目标小时工资增速由生产率传导系数 $`\chi_w`$、就业敏感度 $`\phi`$、议价强度和向 $`\omega^{\ast}`$ 回归的修正共同决定：

$$
g_{j,t}^{w\ast}=\chi_w\widehat g_{p,t}
+\mathrm{clip}\!\left(\phi(x_{j,t}-x_{j,0});-0.06,0.06\right)
+0.015(\mathcal L-0.30)
-0.25\ln\!\left(\frac{\mathrm{clip}(\omega_t;0.05,1.5)}{\omega^{\ast}}\right).
$$

就业越紧张、议价越强，目标工资增速越高。实际劳动份额高于目标时，最后的对数项抑制工资进一步增长；低于目标时则支持追赶。

工资增速状态逐渐调整并受到上下限约束，小时工资随后按指数方式更新：

$$
g_{j,t+\Delta t}^{w}=\mathrm{clip}\!\left[g_{j,t}^{w}+0.5(g_{j,t}^{w\ast}-g_{j,t}^{w})\Delta t;-0.10,0.15\right],
$$

$$
w_{j,t+\Delta t}=w_{j,t}e^{g_{j,t+\Delta t}^{w}\Delta t}.
$$

这种渐进调整表示合同与分配冲突，而不是所有劳动组瞬时清算到同一个工资水平。

工时机制把生产率增长快于产出增长的一部分差额转化为闲暇，$`\tau_\ell`$ 是工时响应系数：

$$
g_{j,t+\Delta t}^{\ell}=\mathrm{clip}\!\left[-\tau_\ell\mathcal L\max(0,\widehat g_{p,t}-\widehat g_{Y,t});-0.04,0.04\right],
$$

$$
\ell_{j,t+\Delta t}=\mathrm{clip}\!\left(\ell_{j,t}e^{g_{j,t+\Delta t}^{\ell}\Delta t};0.30,1.30\right).
$$

当生产率比产出增长更快时，较强的劳工议价可以推动缩短工时，而不是让全部劳动节约都表现为失业。

专家供给同样缓慢调整。令 $`s_{S,t}=L_{S,t}/(L_{S,t}+L_{O,t})`$ 为非所有者人口中的专家比例，$`\lambda_S`$ 为培养速度，$`c_{cred}`$ 为认证准入收紧程度。其目标响应公共支出相对基期的变化、当前专家工资溢价相对初始值的变化以及认证稀缺：

$$
s_{S,t}^{\ast}=\mathrm{clip}\!\left[
s_{S,0}+0.20\left(\frac{G_{t-\Delta t}}{Y_{t-\Delta t}}-g_0\right)
+0.01\ln\!\left(\frac{w_{S,t}/w_{O,t}}{w_{S,0}/w_{O,0}}\right)-c_{cred};0.02,0.60
\right],
$$

$$
s_{S,t}=s_{S,t-\Delta t}+\lambda_S(s_{S,t}^{\ast}-s_{S,t-\Delta t})\Delta t,
\qquad
L_{S,t}=(1-P_K)s_{S,t},\quad L_{O,t}=1-P_K-L_{S,t}.
$$

公共服务扩大和专家工资溢价上升会提高专家培养目标，认证收紧则降低目标。调整滞后表示教育培训过程，而非职业可以瞬时转换。

### 8. 财产收入、租金、税收与转移支付

总财产收入 $`\Pi_t`$ 是产出扣除两类工资后的余额，由生产性利润 $`\Pi_{P,t}`$ 以及知识产权、能源和材料租金 $`R_{IP,t}`$、$`R_{E,t}`$、$`R_{M,t}`$ 构成：

$$
\Pi_t=Y_t-W_{S,t}-W_{O,t},
\qquad
\Pi_t=\Pi_{P,t}+R_{IP,t}+R_{E,t}+R_{M,t}.
$$

这是收入分配恒等式，并不意味着所有财产收入都是通常意义上的生产性利润。

租金权重取决于竞争政策 $`\mathcal P`$，以及需求对能源产能 $`Q_{E,t}=E_t/\kappa_{E,t}`$ 和材料产能 $`Q_{M,t}=M_t/\kappa_{M,t}`$ 的压力：

$$
q_{IP,t}=0.24(1-\mathcal P),\quad
q_{E,t}=0.05\left[1+2\max(0,D_t/Q_{E,t}-1)\right],
$$

$$
q_{M,t}=0.08\left[1+2\max(0,D_t/Q_{M,t}-1)\right].
$$

竞争政策越强，知识产权租金越低；需求超过相应产能时，能源或材料稀缺租金越高。对租金类别 $`k\in\lbrace IP,E,M\rbrace`$，若 $`\Pi_t>0`$，各项租金为 $`R_{k,t}=\Pi_tq_{k,t}\min[1,0.65/(q_{IP,t}+q_{E,t}+q_{M,t})]`$，所以总租金不超过财产收入的 $`65\%`$。若 $`\Pi_t\leq0`$，三项租金均为零，且 $`\Pi_{P,t}=\Pi_t`$。

每个阶级按份额 $`\theta_{c,t}`$ 持有财产和政府利息索取权。设实际有效利率为 $`i`$，阶级总收入为

$$
Y_{c,t}^g=W_{c,t}+\theta_{c,t}(\Pi_t+iB_t),
\qquad W_{K,t}=0.
$$

因此，控制性所有者没有工资，专家和一般家庭则可以同时获得劳动收入与按所有权份额分配的财产收入。

所得税率 $`\tau_{c,t}`$ 包含校准得到的共同尺度 $`\zeta`$、改革调整 $`\mathcal R`$ 和由 $`\phi_B`$ 控制的债务反馈附加税。该尺度校准为使初始赤字接近 $`g^TB_0`$，并限制在 $`[0.05,3]`$：

$$
\begin{aligned}
\tau_{K,t}&=\mathrm{clip}\!\left[\zeta(0.45+0.10\mathcal R)+0.05\phi_B\max(0,B_t/Y_t-b_0);0,0.95\right],\\
\tau_{S,t}&=\mathrm{clip}\!\left[\zeta(0.25+0.02\mathcal R)+0.05\phi_B\max(0,B_t/Y_t-b_0);0,0.95\right],\\
\tau_{O,t}&=\mathrm{clip}\!\left[\zeta(0.21-0.03\mathcal R)+0.05\phi_B\max(0,B_t/Y_t-b_0);0,0.95\right].
\end{aligned}
$$

分配改革提高所有者与专家的基准税率项，降低一般家庭的基准税率项。债务率超过基期时，若财政反馈启用，三个阶级都承担共同附加税。

有效租金税率 $`\tau_{R,t}`$ 从基础税率 $`\tau_R^{base}`$ 出发。总转移支付 $`\mathcal T_t`$ 包含基准转移支付率 $`\bar T`$、改革增量和失业率高于 $`U_0`$ 时的自动稳定器；各阶级获得的转移支付记为 $`T_{c,t}`$：

$$
\tau_{R,t}=\mathrm{clip}(\tau_R^{base}+0.15\mathcal R;0,0.90),
$$

$$
\mathcal T_t=Y_t\max\!\left[0,\bar T+0.04\mathcal R+0.20\max(0,U_t-U_0)\right],
\qquad
(T_{K,t},T_{S,t},T_{O,t})=(0,0.25\mathcal T_t,0.75\mathcal T_t).
$$

改革提高租金税和转移支付，失业上升会触发额外转移。专家获得其中的 $`25\%`$，一般家庭获得 $`75\%`$，控制性所有者在这一简化规则中不获得转移支付。

所得税只对正的总收入征收，租金税按所持租金份额征收。可支配收入 $`Y_{c,t}^{disp}`$ 等于总收入减去两类税收，再加上转移支付：

$$
Tax_{c,t}^{income}=\tau_{c,t}\max(0,Y_{c,t}^g),\qquad
Tax_{c,t}^{rent}=\tau_{R,t}\theta_{c,t}(R_{IP,t}+R_{E,t}+R_{M,t}),
$$

$$
Y_{c,t}^{disp}=Y_{c,t}^g-Tax_{c,t}^{income}-Tax_{c,t}^{rent}+T_{c,t}.
$$

投资使用的税后净回报为 $`r_t^{net,\tau}=[(\Pi_{P,t}-\delta K_t)/K_t](1-\tau_{K,t})`$，其中 $`K_t>0`$。计算时先从生产性利润中扣除折旧，再考虑所有者所得税。

以 $`Tax_t`$ 表示所得税与租金税总额，财政赤字和私人储蓄为

$$
Deficit_t=G_t+\mathcal T_t+iB_t-Tax_t,
\qquad
S_{private,t}=\sum_cY_{c,t}^{disp}-C_t=I_t+Deficit_t.
$$

第一式是政府预算核算，第二式由模型的收入与支出核算推出，不是额外添加的家庭行为方程。

报告的基尼系数根据三组人口份额和阶级人均可支配收入，对组间洛伦兹曲线进行梯形积分。各阶级可支配收入均非负时，它是忽略组内差异的**组间不平等下界**，不是完整的个人收入基尼系数。若某阶级可支配收入为负，则只能把它理解为程序约定的分组指标，不能继续解释为严格的个人基尼下界。

### 9. 资本、债务与所有权动态

投资增加资本，普通折旧扣除 $`\delta K_t`$，商业化创新还以系数 $`\delta_{cd}`$ 造成额外的创造性破坏：

$$
K_{t+\Delta t}=\max\!\left(0.05,\,
K_t+\left[I_t-\delta K_t-\delta_{cd}J_tK_t\right]\Delta t\right).
$$

下限是数值保护。政府债务按财政赤字累积，社会所有权速度 $`s_{own}`$ 则逐渐把财产索取权从控制性所有者转移出去。专家财产份额 $`\theta_S`$ 固定：

$$
B_{t+\Delta t}=B_t+Deficit_t\Delta t,
\qquad
\theta_{K,t+\Delta t}=\mathrm{clip}(\theta_{K,t}-s_{own}\Delta t;0.05,1-\theta_S).
$$

一般家庭的财产份额为 $`\theta_{O,t}=1-\theta_{K,t}-\theta_S`$。因此，社会所有权机制重新分配财产索取权，而不是销毁财富，也不会凭空增加产出。

### 10. 固定种子敏感性分析

敏感性视图使用种子 `20261223` 运行 80 条确定性模拟路径。每条路径开始时，用相互独立的伪随机标准正态数 $`\epsilon`$ 扰动五个参数；抽得的一组参数在整条路径中保持不变，并不是每季度重新施加随机冲击：

$$
g_A'=\mathrm{clip}(g_Ae^{0.35\epsilon};0,0.30),
\qquad
\lambda_z'=\mathrm{clip}(\lambda_ze^{0.25\epsilon};0.02,0.80),
$$

$$
s_{sub}'=\mathrm{clip}(s_{sub}+0.08\epsilon;0,1),
\quad
g_E'=\mathrm{clip}(g_E+0.005\epsilon;-0.05,0.10),
\quad
g_M'=\mathrm{clip}(g_M+0.005\epsilon;-0.05,0.08).
$$

AI 增速和采用速度采用乘法扰动，需求替代比例和物质供给增速采用加法扰动。扇形图给出产出、失业率、劳动份额和产能利用率在不同路径间的样本中位数与第 10/90 百分位数。固定种子只保证可复现；这些区间是**情景敏感性区间**，不是估计得到的预测分布或频率学置信区间。

## 情景与输出

| 情景 | 主要实验 |
| --- | --- |
| 中性延续 | 渐进扩散与制度延续 |
| AI 加速 | 能力、采用和任务重组加快，分配改革较弱 |
| 共享繁荣 | 快速 AI 与更强的工时、税收、转移支付、租金和所有权改革 |
| 资源紧缩 | 能源与材料供给负增长，强度下降减慢 |
| 人类节点 | 认证收紧、监督需求与专家稀缺增强 |
| 创新投资 | 研发和商业化增强，进入成本与需求替代下降 |

全部参数均有中性情景默认值，但这些默认值不是计量估计结果。表中仅列出每种预设的主要实验；完整覆盖值、默认值与取值范围见 [`src/parameters.js`](src/parameters.js)。输出包括 $Y,Q,D,u,U,\omega$、阶级可支配收入、组间基尼、带薪与生产所需劳动、工时、资本、债务、利润、租金、能源/资源吞吐、瓶颈类型和核算残差。

## 开发与验证

需要较新的 Node.js 运行时，无第三方运行时依赖。

```bash
# 运行模型、图表、单文件和中英文一致性测试
node --test tests/*.test.js

# 重新构建中文单文件
node build-standalone.mjs

# 重新构建英文单文件
node build-english.mjs

# 可选：在 http://127.0.0.1:5173 启动开发预览
node server.mjs
```

英文构建器发现中文字符或全角标点残留时会主动失败。测试覆盖静态恒等式、存量—流量闭合、工时、社会所有权、物理瓶颈、组间基尼、可复现敏感性分析、六种预设、参数验证、SVG 路径、单文件语法和中文版保留。

## 仓库结构

```text
index.html              自包含中文模拟器
index-en.html           自包含英文模拟器
src/model.js            共用动力系统与敏感性分析
src/parameters.js       参数、默认值、范围与预设
src/charts.js           原生 SVG 图表与导出
src/app.js              界面、播放、视图与数据导出
src/page.html           中文 HTML 源模板
styles.css              共用界面样式
build-standalone.mjs    中文单文件构建器
build-english.mjs       英文翻译与单文件构建器
tests/                  Node 测试套件
analysis.txt            原始中文调研笔记
```

## 适用范围与局限

模型不包含私人银行信用、资产价格重估、国际贸易、气候损害、内生价格通胀和完整的金融资产组合部门。初始比率是发达经济体的风格化锚点，不是带版本数据集的计量校准。AI 扩散、自动化上限、商业化、新任务和制度改革仍是明确的情景假设。使用时应每次只改变一个机制，或使用一组事先明确界定的联动参数；检查核算审计并比较多个情景，而不是把单一路径当作预测。

## 参考文献

以下文献为模型机制提供理论基础；它们**不意味着**上述简约形式方程或参数值由原作者估计得到。

1. Acemoglu, D., & Restrepo, P. (2018). “The Race between Man and Machine: Implications of Technology for Growth, Factor Shares, and Employment.” *American Economic Review*, **108**(6), 1488–1542. [https://doi.org/10.1257/aer.20160696](https://doi.org/10.1257/aer.20160696)。——任务替代、新任务恢复、要素份额与就业。
2. Acemoglu, D., & Restrepo, P. (2019). “Automation and New Tasks: How Technology Displaces and Reinstates Labor.” *Journal of Economic Perspectives*, **33**(2), 3–30. [https://doi.org/10.1257/jep.33.2.3](https://doi.org/10.1257/jep.33.2.3)。——任务框架中的替代效应与新任务反向机制。
3. Bhaduri, A., & Marglin, S. (1990). “Unemployment and the Real Wage: The Economic Basis for Contesting Political Ideologies.” *Cambridge Journal of Economics*, **14**(4), 375–393. [https://doi.org/10.1093/oxfordjournals.cje.a035141](https://doi.org/10.1093/oxfordjournals.cje.a035141)。——工资主导/利润主导的需求与分配体制。
4. Goodwin, R. M. (1967). “A Growth Cycle.” 载 C. H. Feinstein 编，*Socialism, Capitalism and Economic Growth: Essays Presented to Maurice Dobb*, 54–58. Cambridge University Press。——就业—工资分配冲突；本实现另加入目标劳动份额修正与调整边界。
5. Aghion, P., & Howitt, P. (1992). “A Model of Growth Through Creative Destruction.” *Econometrica*, **60**(2), 323–351. [https://doi.org/10.2307/2951599](https://doi.org/10.2307/2951599)。——创新与既有资本淘汰。
6. Kalecki, M. (1971). *Selected Essays on the Dynamics of the Capitalist Economy 1933–1970*. Cambridge University Press。——有效需求、投资与利润实现。
7. Godley, W., & Lavoie, M. (2007). *Monetary Economics: An Integrated Approach to Credit, Money, Income, Production and Wealth*. Palgrave Macmillan。——存量—流量一致性；本仓库实现的是较小的实际经济子系统，而非其完整货币模型。

第 1—3 和第 5 项的 DOI 书目信息已通过 Crossref 与出版方记录核对；其余专著和论文集章节未添加未经确认的 DOI 链接。
