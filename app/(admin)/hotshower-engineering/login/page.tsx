import style from './login.module.css';

// 로그인 화면. 입력한 값은 고정된 주소(/hotshower-engineering/login/submit, login/submit/route.ts)로 보냄:
// 로그인 시도가 반드시 그 주소를 거쳐야 방화벽의 시도 횟수 제한이 빠짐없이 걸림
const LoginFom = () => {

    return <div className={style.loginCotainer}>
        <form action="/hotshower-engineering/login/submit" method="post" className="w-full max-w-sm space-y-3">
            <div className={style.loginInputContainer}>
                <div>
                    <input
                        type="text"
                        name="eg"
                        autoFocus
                    />
                </div>
                <div>
                    <input
                        name="code"
                        autoFocus
                        pattern="\d*"
                    />
                </div>
                <button>로그인</button>
            </div>
        </form>
    </div>;
};
export default LoginFom;