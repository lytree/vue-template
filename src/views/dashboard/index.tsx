import { defineComponent } from 'vue'
import { useRouter } from 'vue-router'
import { useUserStore } from '@/stores'
import { WorkbenchView, type WorkbenchDestination } from '../../../templates/saas/workbench'
const paths:Record<WorkbenchDestination,string>={table:'/list/table',edit:'/form',settings:'/settings'}
export default defineComponent({
 name:'DashboardPage',
 setup(){
  const store=useUserStore(),router=useRouter()
  return()=> <WorkbenchView name={store.info.name} hrefFor={key=>router.resolve(paths[key]).href} navigate={key=>void router.push(paths[key])}/>
 }
})
