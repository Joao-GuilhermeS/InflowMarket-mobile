export default async (page) => {
  const errors=[];
  page.on('pageerror',error=>errors.push(error.message));
  await page.emulateMedia({colorScheme:'dark'});
  await page.goto('http://127.0.0.1:4183/financeiro');
  await page.getByRole('heading',{name:'Acesse sua conta'}).waitFor();
  const colors=await page.evaluate(()=>({body:getComputedStyle(document.body).backgroundColor,form:getComputedStyle(document.querySelector('[aria-labelledby=login-title]')).backgroundColor,dark:document.documentElement.classList.contains('dark')}));
  if(colors.body!=='rgb(255, 255, 255)' || colors.form!=='rgb(255, 255, 255)' || colors.dark) throw Error('Tema branco não preservado');
  await page.screenshot({path:'output/playwright/deploy-login-desktop.png',fullPage:true});
  await page.setViewportSize({width:375,height:812});
  await page.waitForFunction(()=>document.documentElement.scrollWidth<=innerWidth);
  await page.screenshot({path:'output/playwright/deploy-login-mobile.png',fullPage:true});
  if(errors.length) throw Error(errors.join('\n'));
  await page.route('**/assets/bootstrap-*.js',route=>route.abort());
  await page.reload();
  await page.getByRole('heading',{name:'Não foi possível iniciar o InflowMarket',exact:true}).waitFor();
  await page.getByRole('button',{name:'Tentar novamente',exact:true}).waitFor();
  await page.screenshot({path:'output/playwright/deploy-startup-fallback.png',fullPage:true});
  await page.unroute('**/assets/bootstrap-*.js');
  await page.reload();
  await page.getByRole('heading',{name:'Acesse sua conta'}).waitFor();
  return {resultado:'PASS: build de produção, rota direta, login, fundo branco com SO escuro, mobile e fallback de inicialização',colors};
}
